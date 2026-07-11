"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";
import { withUserRLS } from "@/lib/db/with-rls";
import { createClient } from "@/lib/supabase/server";
import { insertAuditLog } from "@/lib/audit";
import { analyzeRows } from "@/lib/import-export/analyze";
import { parseCsv } from "@/lib/import-export/csv";
import {
  detectFormatFromCsvHeaders,
  extractAppCsvRows,
  extractGenericCsvRows,
  extractJsonRows,
} from "@/lib/import-export/extract";
import { decideDuplicateAction } from "@/lib/import-export/duplicate-strategy";
import { parseBackupJson } from "@/lib/import-export/json";
import { duplicateKey, findExistingEntries } from "@/lib/import-export/match";
import { detectColumnMapping } from "@/lib/import-export/normalize";
import type { ColumnMapping, ImportReport } from "@/lib/import-export/types";
import { analyzeImportSchema, runImportSchema } from "@/lib/validations/import-export";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function analyzeImportAction(rawInput: unknown) {
  const user = await requireUser();
  const { fileKind, fileText, mapping } = analyzeImportSchema.parse(rawInput);

  let extracted;
  let detectedMapping: ColumnMapping | undefined;
  let headers: string[] = [];
  let format: "app-csv" | "app-json" | "generic-csv";

  if (fileKind === "json") {
    format = "app-json";
    try {
      const backup = parseBackupJson(fileText);
      extracted = extractJsonRows(backup.collection);
    } catch (e) {
      const message = e instanceof Error ? e.message : "invalid_json";
      return { error: message };
    }
  } else {
    const parsed = parseCsv(fileText);
    headers = parsed.headers;
    if (headers.length === 0) {
      return { error: "empty_file" };
    }
    format = detectFormatFromCsvHeaders(headers);
    if (format === "app-csv") {
      extracted = extractAppCsvRows(parsed.rows);
    } else {
      const effectiveMapping = mapping && Object.keys(mapping).length > 0 ? mapping : detectColumnMapping(headers);
      detectedMapping = effectiveMapping;
      extracted = extractGenericCsvRows(parsed.rows, effectiveMapping);
    }
  }

  const { summary, rows } = await withUserRLS(user.id, (tx) => analyzeRows(tx, user.id, extracted!));

  return { summary, rows, detectedMapping, headers, format };
}

const IMPORT_BATCH_SIZE = 200;

export async function runImportAction(rawInput: unknown) {
  const user = await requireUser();
  const { rows, duplicateStrategy } = runImportSchema.parse(rawInput);

  await insertAuditLog(user.id, "collection.import.started", {
    rowCount: rows.length,
    duplicateStrategy,
  });

  const report: ImportReport = { imported: 0, merged: 0, replaced: 0, skipped: 0, failed: 0, errors: [] };

  for (let i = 0; i < rows.length; i += IMPORT_BATCH_SIZE) {
    const batch = rows.slice(i, i + IMPORT_BATCH_SIZE);

    try {
      await withUserRLS(user.id, async (tx) => {
        // Defense in depth: verify every cardId/cardPrintId in this batch
        // still exists in the catalogue, even though they came from our own
        // analyze step — never trust an ID carried in from a client payload.
        const cardIds = [...new Set(batch.map((r) => r.cardId))];
        const validCardRows = await tx.select({ id: cards.id }).from(cards).where(inArray(cards.id, cardIds));
        const validCardIds = new Set(validCardRows.map((c) => c.id));

        const printIds = [...new Set(batch.map((r) => r.cardPrintId).filter((v): v is string => !!v))];
        const validPrintRows = printIds.length
          ? await tx.select({ id: cardPrints.id }).from(cardPrints).where(inArray(cardPrints.id, printIds))
          : [];
        const validPrintIds = new Set(validPrintRows.map((p) => p.id));

        const existing = await findExistingEntries(tx, user.id, cardIds);
        const toInsert: (typeof userCollection.$inferInsert)[] = [];

        for (const row of batch) {
          if (!validCardIds.has(row.cardId)) {
            report.failed += 1;
            report.errors.push({ rowNumber: row.rowNumber, message: "cardNotFound" });
            continue;
          }
          if (row.cardPrintId && !validPrintIds.has(row.cardPrintId)) {
            report.failed += 1;
            report.errors.push({ rowNumber: row.rowNumber, message: "printNotFound" });
            continue;
          }

          const key = duplicateKey({
            cardId: row.cardId,
            cardPrintId: row.cardPrintId,
            language: row.language,
            condition: row.condition,
          });
          const existingId = existing.get(key);
          const action = decideDuplicateAction(existingId, duplicateStrategy);

          if (action === "skip") {
            report.skipped += 1;
            continue;
          }
          if (action === "merge" && existingId) {
            await tx
              .update(userCollection)
              .set({ quantity: sql`${userCollection.quantity} + ${row.quantity}`, updatedAt: new Date() })
              .where(eq(userCollection.id, existingId));
            report.merged += 1;
            continue;
          }
          if (action === "replace" && existingId) {
            await tx
              .update(userCollection)
              .set({
                quantity: row.quantity,
                purchasePrice: row.purchasePrice !== null ? String(row.purchasePrice) : null,
                purchasedAt: row.purchasedAt ? new Date(row.purchasedAt) : null,
                notes: row.notes,
                isFirstEdition: row.isFirstEdition,
                isFoil: row.isFoil,
                estimatedPrice: row.estimatedPrice !== null ? String(row.estimatedPrice) : null,
                storageLocation: row.storageLocation,
                updatedAt: new Date(),
              })
              .where(eq(userCollection.id, existingId));
            report.replaced += 1;
            continue;
          }

          toInsert.push({
            userId: user.id,
            cardId: row.cardId,
            cardPrintId: row.cardPrintId,
            quantity: row.quantity,
            condition: row.condition,
            language: row.language,
            isFirstEdition: row.isFirstEdition,
            isFoil: row.isFoil,
            purchasePrice: row.purchasePrice !== null ? String(row.purchasePrice) : null,
            estimatedPrice: row.estimatedPrice !== null ? String(row.estimatedPrice) : null,
            purchasedAt: row.purchasedAt ? new Date(row.purchasedAt) : null,
            storageLocation: row.storageLocation,
            notes: row.notes,
          });
        }

        if (toInsert.length > 0) {
          await tx.insert(userCollection).values(toInsert);
          report.imported += toInsert.length;
        }
      });
    } catch (e) {
      for (const row of batch) {
        report.failed += 1;
        report.errors.push({ rowNumber: row.rowNumber, message: e instanceof Error ? e.message : "unknown" });
      }
    }
  }

  if (report.failed > 0) {
    await insertAuditLog(user.id, "collection.import.failed", {
      imported: report.imported,
      merged: report.merged,
      replaced: report.replaced,
      skipped: report.skipped,
      failed: report.failed,
      sampleErrors: report.errors.slice(0, 20),
    });
  } else {
    await insertAuditLog(user.id, "collection.import.completed", {
      imported: report.imported,
      merged: report.merged,
      replaced: report.replaced,
      skipped: report.skipped,
    });
  }

  revalidatePath("/collection");
  revalidatePath("/dashboard");
  revalidatePath("/collection-progress");

  return { report: { ...report, errors: report.errors.slice(0, 50) } };
}
