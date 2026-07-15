"use server";

import { z } from "zod";
import { inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { insertAuditLog } from "@/lib/audit";
import { db } from "@/lib/db";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";
import { withUserRLS } from "@/lib/db/with-rls";
import { createClient } from "@/lib/supabase/server";
import { addCardToCollectionSchema } from "@/lib/validations/collection";
import { matchScannedCardSchema, scannerSearchSchema, searchByCodeSchema } from "@/lib/validations/scanner";
import { normalizeCode, stripTrailingLetter } from "@/lib/scanner/matching/normalize-code";
import { resolveMatch, scoreCandidates, type CandidateInput, type MatchSignals } from "@/lib/scanner/matching/score-candidates";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export type ScannedCatalogCard = {
  id: string;
  name: string;
  nameFr: string | null;
  type: string;
  imageUrlSmall: string | null;
  prints: { id: string; setName: string; setCode: string; setRarity: string | null }[];
};

type BareCard = { id: string; name: string; nameFr: string | null; type: string; imageUrlSmall: string | null };

function emptySignals(): MatchSignals {
  return { codeExact: false, codeNormalizedExact: false, nameFrExact: false, nameEnExact: false, namePrefix: false, nameSimilarity: 0 };
}

// Must match the index expressions in lib/db/schema/cards.ts
// (lower(public.immutable_unaccent(...))) for these comparisons to actually
// use the unaccent/trigram indexes — see lib/actions/catalogue.ts's
// unaccentIlike for the same pattern applied to substring search.
async function attachPrints(rows: BareCard[]): Promise<ScannedCatalogCard[]> {
  if (rows.length === 0) return [];
  const prints = await db
    .select({
      id: cardPrints.id,
      cardId: cardPrints.cardId,
      setName: cardPrints.setName,
      setCode: cardPrints.setCode,
      setRarity: cardPrints.setRarity,
    })
    .from(cardPrints)
    .where(
      inArray(
        cardPrints.cardId,
        rows.map((r) => r.id),
      ),
    );
  return rows.map((card) => ({ ...card, prints: prints.filter((p) => p.cardId === card.id) }));
}

/**
 * Scores catalogue candidates against a recognized card (Phase 10/11/13):
 * the set/print code is the priority signal (shorter, more discriminant
 * than a name) — tried first, against every OCR code candidate — followed
 * by exact French/English name, name prefix, then trigram similarity,
 * against every OCR name candidate. Signals are merged per card id (a card
 * matching on both code and name gets credit for both). The catalogue
 * database is the only source of truth: OCR text is never accepted
 * directly as a cardId. Auto-resolves only when unambiguous (see
 * resolveMatch); otherwise the caller shows candidates for manual pick —
 * and if nothing clears even the lowest tier, `candidates` is empty
 * (status: unrecognized) rather than forcing unrelated guesses.
 */
export async function matchScannedCardAction(rawInput: unknown) {
  await requireUser();
  const { nameCandidates, codeCandidates } = matchScannedCardSchema.parse(rawInput);

  const signalsByCardId = new Map<string, MatchSignals>();

  function merge(cardId: string, partial: Partial<MatchSignals>) {
    const existing = signalsByCardId.get(cardId) ?? emptySignals();
    signalsByCardId.set(cardId, {
      codeExact: existing.codeExact || !!partial.codeExact,
      codeNormalizedExact: existing.codeNormalizedExact || !!partial.codeNormalizedExact,
      nameFrExact: existing.nameFrExact || !!partial.nameFrExact,
      nameEnExact: existing.nameEnExact || !!partial.nameEnExact,
      namePrefix: existing.namePrefix || !!partial.namePrefix,
      nameSimilarity: Math.max(existing.nameSimilarity, partial.nameSimilarity ?? 0),
    });
  }

  // --- Code candidates: priority signal, tried first. ---
  const uniqueCodes = [...new Set(codeCandidates.map(normalizeCode).filter((c) => c.length > 0))];
  for (const code of uniqueCodes) {
    const exactRows = await db
      .select({ cardId: cardPrints.cardId })
      .from(cardPrints)
      .where(sql`upper(${cardPrints.setCode}) = ${code}`);
    for (const row of exactRows) merge(row.cardId, { codeExact: true });

    // "Normalized" tier: matches once a trailing alternate-art letter is
    // stripped from both sides — catches e.g. an OCR'd "LOB-EN001" against
    // a DB row stored as "LOB-EN001A", or the reverse.
    const stripped = stripTrailingLetter(code);
    const normRows = await db
      .select({ cardId: cardPrints.cardId })
      .from(cardPrints)
      .where(sql`regexp_replace(upper(${cardPrints.setCode}), '[A-Z]$', '') = ${stripped}`);
    for (const row of normRows) merge(row.cardId, { codeNormalizedExact: true });
  }

  // --- Name candidates. ---
  const uniqueNames = [...new Set(nameCandidates.map((n) => n.trim().toLowerCase()).filter((n) => n.length >= 2))];
  for (const normalizedName of uniqueNames) {
    const nameRows = await db
      .select({
        id: cards.id,
        nameEnExact: sql<boolean>`lower(public.immutable_unaccent(${cards.name})) = ${normalizedName}`,
        nameFrExact: sql<boolean>`lower(public.immutable_unaccent(${cards.nameFr})) = ${normalizedName}`,
        namePrefix: sql<boolean>`(
          lower(public.immutable_unaccent(${cards.name})) like ${`${normalizedName}%`}
          or lower(public.immutable_unaccent(${cards.nameFr})) like ${`${normalizedName}%`}
        )`,
        nameSimilarity: sql<number>`greatest(
          similarity(lower(public.immutable_unaccent(${cards.name})), ${normalizedName}),
          coalesce(similarity(lower(public.immutable_unaccent(${cards.nameFr})), ${normalizedName}), 0)
        )`,
      })
      .from(cards)
      .where(sql`(
        lower(public.immutable_unaccent(${cards.name})) = ${normalizedName}
        or lower(public.immutable_unaccent(${cards.nameFr})) = ${normalizedName}
        or lower(public.immutable_unaccent(${cards.name})) like ${`${normalizedName}%`}
        or lower(public.immutable_unaccent(${cards.nameFr})) like ${`${normalizedName}%`}
        or lower(public.immutable_unaccent(${cards.name})) % ${normalizedName}
        or lower(public.immutable_unaccent(${cards.nameFr})) % ${normalizedName}
      )`)
      .limit(20);

    for (const row of nameRows) {
      merge(row.id, {
        nameEnExact: row.nameEnExact,
        nameFrExact: row.nameFrExact,
        namePrefix: row.namePrefix,
        nameSimilarity: Number(row.nameSimilarity ?? 0),
      });
    }
  }

  if (signalsByCardId.size === 0) {
    return { candidates: [] as { card: ScannedCatalogCard; score: number }[], resolvedCardId: null as string | null, ambiguous: false };
  }

  const cardRows = await db
    .select({
      id: cards.id,
      name: cards.name,
      nameFr: cards.nameFr,
      type: cards.type,
      imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
    })
    .from(cards)
    .where(inArray(cards.id, [...signalsByCardId.keys()]));

  const cardsById = new Map(cardRows.map((c) => [c.id, c]));
  const inputs: CandidateInput<BareCard>[] = [];
  for (const [cardId, signals] of signalsByCardId) {
    const card = cardsById.get(cardId);
    if (card) inputs.push({ card, signals });
  }

  const scored = scoreCandidates(inputs);
  const { candidates, resolved, ambiguous } = resolveMatch(scored);
  const withPrints = await attachPrints(candidates.map((c) => c.card));

  return {
    candidates: candidates.map((c, i) => ({ card: withPrints[i], score: c.score })),
    resolvedCardId: resolved?.id ?? null,
    ambiguous,
  };
}

/** Free-text fallback search for manual correction — accent-insensitive across both name columns, unlike the plain English-only ilike used by the manual "add card" search box (lib/actions/collection.ts), which is intentionally left untouched. */
export async function searchCardsFromScanAction(rawInput: unknown): Promise<ScannedCatalogCard[]> {
  await requireUser();
  const { query } = scannerSearchSchema.parse(rawInput);
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const term = `%${trimmed}%`;

  const rows = await db
    .select({
      id: cards.id,
      name: cards.name,
      nameFr: cards.nameFr,
      type: cards.type,
      imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
    })
    .from(cards)
    .where(sql`(
      lower(public.immutable_unaccent(${cards.name})) like lower(public.immutable_unaccent(${term}))
      or lower(public.immutable_unaccent(${cards.nameFr})) like lower(public.immutable_unaccent(${term}))
    )`)
    .orderBy(cards.name)
    .limit(20);

  return attachPrints(rows);
}

export type CodeSearchResult = {
  matches: ScannedCatalogCard[];
  /** Set only when exactly one print matched the code — the caller can select it directly instead of showing a variant list ("code manuel rapide", Phase 5). */
  uniqueMatch: ScannedCatalogCard | null;
};

/**
 * Quick manual "search by printed code" for the correction screen — bypasses
 * OCR/fuzzy name matching entirely and looks up the code exactly (allowing
 * the same trailing-alternate-art-letter normalization as the automatic
 * matcher). Puts the matched print(s) first in each card's `prints` array so
 * a caller defaulting to `prints[0]` (as the "add all" flow does) picks the
 * right variant.
 */
export async function searchCardByCodeAction(rawInput: unknown): Promise<CodeSearchResult> {
  await requireUser();
  const { code } = searchByCodeSchema.parse(rawInput);
  const normalized = normalizeCode(code);
  if (normalized.length < 2) return { matches: [], uniqueMatch: null };
  const stripped = stripTrailingLetter(normalized);

  const printRows = await db
    .select({ cardId: cardPrints.cardId, printId: cardPrints.id })
    .from(cardPrints)
    .where(sql`upper(${cardPrints.setCode}) = ${normalized} or regexp_replace(upper(${cardPrints.setCode}), '[A-Z]$', '') = ${stripped}`)
    .limit(20);

  if (printRows.length === 0) return { matches: [], uniqueMatch: null };

  const cardIds = [...new Set(printRows.map((r) => r.cardId))];
  const cardRows = await db
    .select({
      id: cards.id,
      name: cards.name,
      nameFr: cards.nameFr,
      type: cards.type,
      imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
    })
    .from(cards)
    .where(inArray(cards.id, cardIds));

  const withPrints = await attachPrints(cardRows);
  const matchedPrintIds = new Set(printRows.map((r) => r.printId));
  const matches = withPrints.map((card) => ({
    ...card,
    prints: [...card.prints].sort((a, b) => Number(matchedPrintIds.has(b.id)) - Number(matchedPrintIds.has(a.id))),
  }));

  const uniqueMatch = printRows.length === 1 && matches.length === 1 ? matches[0] : null;
  return { matches, uniqueMatch };
}

const addScannedCardsSchema = z.object({ items: z.array(addCardToCollectionSchema).min(1).max(50) });

/** Bulk-inserts every queued card from a continuous-scan session in one go — reuses the same per-item validation as the single "add card" flow (lib/validations/collection.ts) without touching lib/actions/collection.ts. */
export async function addScannedCardsAction(rawInput: unknown) {
  const user = await requireUser();
  const { items } = addScannedCardsSchema.parse(rawInput);

  await withUserRLS(user.id, async (tx) => {
    await tx.insert(userCollection).values(
      items.map((data) => ({
        userId: user.id,
        cardId: data.cardId,
        cardPrintId: data.cardPrintId ?? null,
        quantity: data.quantity,
        condition: data.condition,
        language: data.language,
        isFirstEdition: data.isFirstEdition,
        isFoil: data.isFoil,
        purchasePrice: data.purchasePrice != null ? String(data.purchasePrice) : null,
        storageLocation: data.storageLocation ?? null,
        notes: data.notes ?? null,
      })),
    );
  });

  await insertAuditLog(user.id, "collection.card_added", { count: items.length, source: "scanner" });
  revalidatePath("/collection");
  revalidatePath("/dashboard");
  return { success: true as const, count: items.length };
}
