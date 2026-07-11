import { isAppCsvHeaders } from "./csv";
import type { ColumnMapping, CollectionBackupEntry } from "./types";
import type { ExtractedRow } from "./analyze";

function toNumber(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (trimmed === "") return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

function toNullableString(value: string | undefined): string | null {
  if (value === undefined) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function detectFormatFromCsvHeaders(headers: string[]): "app-csv" | "generic-csv" {
  return isAppCsvHeaders(headers) ? "app-csv" : "generic-csv";
}

export function extractAppCsvRows(csvRows: Record<string, string>[]): ExtractedRow[] {
  return csvRows.map((raw, index) => ({
    rowNumber: index + 1,
    providedCardId: raw.cardId || undefined,
    input: {
      cardName: raw.nameFr || raw.nameEn || undefined,
      ygoprodeckId: toNumber(raw.ygoprodeckId),
      setName: raw.setName || undefined,
      setCode: raw.setCode || undefined,
      rarity: raw.rarity || undefined,
      language: raw.language || undefined,
      condition: raw.condition || undefined,
      quantity: toNumber(raw.quantity),
      purchasePrice: toNumber(raw.purchasePrice) ?? null,
      purchasedAt: toNullableString(raw.purchasedAt),
      notes: toNullableString(raw.notes),
    },
  }));
}

export function extractGenericCsvRows(csvRows: Record<string, string>[], mapping: ColumnMapping): ExtractedRow[] {
  return csvRows.map((raw, index) => {
    const get = (field: keyof ColumnMapping): string | undefined => {
      const header = mapping[field];
      if (!header) return undefined;
      return raw[header];
    };
    return {
      rowNumber: index + 1,
      input: {
        cardName: get("cardName") || undefined,
        ygoprodeckId: toNumber(get("ygoprodeckId")),
        setName: get("setName") || undefined,
        setCode: get("setCode") || undefined,
        rarity: get("rarity") || undefined,
        language: get("language") || undefined,
        condition: get("condition") || undefined,
        quantity: toNumber(get("quantity")),
        purchasePrice: toNumber(get("purchasePrice")) ?? null,
        notes: toNullableString(get("notes")),
      },
    };
  });
}

export function extractJsonRows(entries: CollectionBackupEntry[]): ExtractedRow[] {
  return entries.map((entry, index) => ({
    rowNumber: index + 1,
    providedCardId: entry.cardId,
    providedCardPrintId: entry.cardPrintId ?? undefined,
    input: {
      ygoprodeckId: entry.ygoprodeckId,
      setName: entry.setName ?? undefined,
      setCode: entry.setCode ?? undefined,
      rarity: entry.setRarity ?? undefined,
      language: entry.language,
      condition: entry.condition,
      quantity: entry.quantity,
      purchasePrice: entry.purchasePrice,
      purchasedAt: entry.purchasedAt,
      notes: entry.notes,
      isFirstEdition: entry.isFirstEdition,
      isFoil: entry.isFoil,
      estimatedPrice: entry.estimatedPrice,
      storageLocation: entry.storageLocation,
    },
  }));
}
