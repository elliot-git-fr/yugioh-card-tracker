import "server-only";
import { inArray, sql } from "drizzle-orm";
import type { db } from "@/lib/db";
import { cards } from "@/lib/db/schema";
import { normalizeCondition, normalizeLanguage } from "./normalize";
import {
  duplicateKey,
  findExistingEntries,
  pickPrint,
  resolveCardCandidatesBatch,
  resolvePrintsForCards,
} from "./match";
import type { AnalysisSummary, AnalyzedRow, AnalyzedRowInput, CardCandidate } from "./types";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type ExtractedRow = {
  rowNumber: number;
  input: AnalyzedRowInput;
  /** Present for app-csv/app-json rows that carry our own IDs — verified, never trusted blindly. */
  providedCardId?: string;
  providedCardPrintId?: string;
  /** Set when extraction itself already failed (e.g. unparseable quantity) — skips resolution entirely. */
  extractionError?: string;
};

const MAX_NOTES_LENGTH = 2000;
// C0 control characters other than tab (\x09), LF (\x0A) and CR (\x0D) —
// they have no business in a free-text notes field.
const CONTROL_CHARS = new RegExp("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]", "g");

export function sanitizeNotes(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(CONTROL_CHARS, "").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, MAX_NOTES_LENGTH);
}

function parseQuantity(raw: string | number | undefined): number | { error: string } {
  if (raw === undefined || raw === "") return 1;
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1 || num > 999) {
    return { error: "invalidQuantity" };
  }
  return num;
}

function parsePrice(raw: string | number | null | undefined): number | null | { error: string } {
  if (raw === undefined || raw === null || raw === "") return null;
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 0 || num > 1_000_000) return { error: "invalidPrice" };
  return num;
}

/**
 * Field-level validation + normalization, before any database round trip.
 * Rows that fail here never need a card/print lookup at all.
 */
export function validateExtractedRow(row: ExtractedRow): AnalyzedRow {
  if (row.extractionError) {
    return { rowNumber: row.rowNumber, status: "invalid", message: row.extractionError, input: row.input };
  }

  const quantity = parseQuantity(row.input.quantity);
  if (typeof quantity === "object") {
    return { rowNumber: row.rowNumber, status: "invalid", message: quantity.error, input: row.input };
  }

  const price = parsePrice(row.input.purchasePrice);
  if (price !== null && typeof price === "object") {
    return { rowNumber: row.rowNumber, status: "invalid", message: price.error, input: row.input };
  }

  const language = normalizeLanguage(row.input.language) ?? "fr";
  const condition = normalizeCondition(row.input.condition) ?? "near_mint";

  if (!row.providedCardId && !row.input.cardName && row.input.ygoprodeckId === undefined) {
    return { rowNumber: row.rowNumber, status: "invalid", message: "missingCardIdentifier", input: row.input };
  }

  return {
    rowNumber: row.rowNumber,
    status: "ready", // provisional — the resolution pass below may downgrade this
    input: row.input,
    resolved: {
      quantity,
      condition,
      language,
      purchasePrice: price as number | null,
      purchasedAt: row.input.purchasedAt ?? null,
      isFirstEdition: row.input.isFirstEdition ?? false,
      isFoil: row.input.isFoil ?? false,
      estimatedPrice: row.input.estimatedPrice ?? null,
      storageLocation: sanitizeNotes(row.input.storageLocation),
      notes: sanitizeNotes(row.input.notes),
    },
  };
}

/**
 * Resolves cards/prints/duplicates for a whole batch of rows using a fixed
 * number of grouped queries (never one query per row), then returns the
 * fully analyzed rows plus a summary.
 */
export async function analyzeRows(
  tx: Tx,
  userId: string,
  extracted: ExtractedRow[],
): Promise<{ summary: AnalysisSummary; rows: AnalyzedRow[] }> {
  const byRowNumber = new Map(extracted.map((r) => [r.rowNumber, r]));
  const validated = extracted.map((r) => validateExtractedRow(r));

  // Step 1: verify any client-provided cardIds actually exist (never trust
  // an ID from an uploaded file without checking it against the catalogue).
  const providedIds = [...new Set(extracted.map((r) => r.providedCardId).filter((v): v is string => !!v))];
  const verifiedCards = new Map<string, CardCandidate>();
  if (providedIds.length > 0) {
    const rows = await tx
      .select({
        cardId: cards.id,
        name: cards.name,
        nameFr: cards.nameFr,
        imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
      })
      .from(cards)
      .where(inArray(cards.id, providedIds));
    for (const row of rows) verifiedCards.set(row.cardId, { ...row });
  }

  function verifiedCardFor(rowNumber: number): CardCandidate | undefined {
    const providedCardId = byRowNumber.get(rowNumber)?.providedCardId;
    return providedCardId ? verifiedCards.get(providedCardId) : undefined;
  }

  // Step 2: for rows without a (verified) provided cardId, resolve by
  // ygoprodeckId/name in one batched pass.
  const needsCardLookup = validated
    .filter((r) => r.status === "ready" && !verifiedCardFor(r.rowNumber))
    .map((r) => ({ rowNumber: r.rowNumber, ygoprodeckId: r.input.ygoprodeckId, cardName: r.input.cardName }));
  const cardCandidatesByRow = await resolveCardCandidatesBatch(tx, needsCardLookup);

  // Step 3: assign a resolved cardId (or mark ambiguous/invalid).
  for (const row of validated) {
    if (row.status !== "ready") continue;
    const verified = verifiedCardFor(row.rowNumber);
    if (verified) {
      row.cardId = verified.cardId;
      continue;
    }

    const candidates = cardCandidatesByRow.get(row.rowNumber) ?? [];
    if (candidates.length === 0) {
      row.status = "invalid";
      row.message = "cardNotFound";
    } else if (candidates.length > 1) {
      row.status = "ambiguous";
      row.cardCandidates = candidates;
    } else {
      row.cardId = candidates[0].cardId;
    }
  }

  // Step 4: gather every candidate card's prints in one more batched pass,
  // then narrow down to a single print (or flag ambiguous).
  const resolvedCardIds = [...new Set(validated.map((r) => r.cardId).filter((v): v is string => !!v))];
  const printsByCard = await resolvePrintsForCards(tx, resolvedCardIds);

  for (const row of validated) {
    if (row.status !== "ready" || !row.cardId) continue;
    const providedCardPrintId = byRowNumber.get(row.rowNumber)?.providedCardPrintId;
    const prints = printsByCard.get(row.cardId) ?? [];

    if (providedCardPrintId) {
      const match = prints.find((p) => p.id === providedCardPrintId);
      if (match) {
        row.cardPrintId = match.id;
        continue;
      }
      // Provided print id doesn't exist (anymore) — fall through to
      // hint-based resolution instead of failing the whole row.
    }

    if (prints.length === 0) {
      row.cardPrintId = null; // generic entry, same as the manual "quick add" flow
      continue;
    }

    const picked = pickPrint(prints, {
      setName: row.input.setName,
      setCode: row.input.setCode,
      rarity: row.input.rarity,
    });
    if (picked) {
      row.cardPrintId = picked.id;
    } else {
      row.status = "ambiguous";
      row.printCandidates = prints;
    }
  }

  // Step 5: duplicate detection against the user's existing collection,
  // batched by the resolved cardIds.
  const readyCardIds = validated.filter((r) => r.status === "ready" && r.cardId).map((r) => r.cardId!);
  const existing = await findExistingEntries(tx, userId, readyCardIds);
  for (const row of validated) {
    if (row.status !== "ready" || !row.cardId || !row.resolved) continue;
    const key = duplicateKey({
      cardId: row.cardId,
      cardPrintId: row.cardPrintId ?? null,
      language: row.resolved.language,
      condition: row.resolved.condition,
    });
    const existingId = existing.get(key);
    if (existingId) {
      row.status = "duplicate";
      row.duplicateOfEntryId = existingId;
    }
  }

  const summary: AnalysisSummary = {
    totalRows: validated.length,
    ready: validated.filter((r) => r.status === "ready").length,
    ambiguous: validated.filter((r) => r.status === "ambiguous").length,
    invalid: validated.filter((r) => r.status === "invalid").length,
    duplicate: validated.filter((r) => r.status === "duplicate").length,
    ignored: validated.filter((r) => r.status === "ignored").length,
  };

  return { summary, rows: validated };
}
