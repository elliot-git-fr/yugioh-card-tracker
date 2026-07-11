import { z } from "zod";
import { CARD_CONDITIONS, CARD_LANGUAGES } from "./collection";
import { DUPLICATE_STRATEGIES, MAPPABLE_FIELDS } from "@/lib/import-export/types";

export const MAX_IMPORT_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ROWS = 5000;

export const importFileMetaSchema = z.object({
  name: z.string().min(1).max(255),
  size: z
    .number()
    .int()
    .min(0)
    .max(MAX_IMPORT_FILE_SIZE_BYTES, "File too large"),
  type: z.string().max(100).optional(),
});

const columnMappingShape = Object.fromEntries(
  MAPPABLE_FIELDS.map((field) => [field, z.string().trim().min(1).max(200).optional()]),
) as Record<(typeof MAPPABLE_FIELDS)[number], z.ZodOptional<z.ZodString>>;

export const columnMappingSchema = z.object(columnMappingShape);

export const analyzeImportSchema = z.object({
  // The client only knows the file extension — whether a CSV is our own
  // export or a generic one is detected server-side from its headers.
  fileKind: z.enum(["csv", "json"]),
  fileText: z.string().max(MAX_IMPORT_FILE_SIZE_BYTES * 2),
  mapping: columnMappingSchema.optional(),
});

export const importOptionsSchema = z.object({
  duplicateStrategy: z.enum(DUPLICATE_STRATEGIES),
});

export const collectionBackupEntrySchema = z.object({
  cardId: z.string().uuid(),
  ygoprodeckId: z.number().int(),
  cardPrintId: z.string().uuid().nullable(),
  setName: z.string().nullable(),
  setCode: z.string().nullable(),
  setRarity: z.string().nullable(),
  language: z.string(),
  condition: z.string(),
  quantity: z.number().int().min(1).max(999),
  isFirstEdition: z.boolean(),
  isFoil: z.boolean(),
  purchasePrice: z.number().nullable(),
  estimatedPrice: z.number().nullable(),
  purchasedAt: z.string().nullable(),
  storageLocation: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: z.string(),
});

export const collectionBackupSchema = z.object({
  version: z.number().int().positive(),
  exportedAt: z.string(),
  app: z.literal("yugioh-card-tracker"),
  locale: z.string(),
  collection: z.array(collectionBackupEntrySchema).max(MAX_IMPORT_ROWS),
});

const resolvedImportRowSchema = z.object({
  rowNumber: z.number().int(),
  cardId: z.string().uuid(),
  cardPrintId: z.string().uuid().nullable(),
  quantity: z.coerce.number().int().min(1).max(999),
  condition: z.enum(CARD_CONDITIONS),
  language: z.enum(CARD_LANGUAGES),
  purchasePrice: z.number().min(0).max(1_000_000).nullable(),
  purchasedAt: z.string().nullable(),
  notes: z.string().trim().max(2000).nullable(),
  isFirstEdition: z.boolean().default(false),
  isFoil: z.boolean().default(false),
  estimatedPrice: z.number().min(0).max(1_000_000).nullable().default(null),
  storageLocation: z.string().trim().max(200).nullable().default(null),
});

export const runImportSchema = z.object({
  rows: z.array(resolvedImportRowSchema).min(1).max(MAX_IMPORT_ROWS),
  duplicateStrategy: z.enum(DUPLICATE_STRATEGIES),
});

export type ResolvedImportRow = z.infer<typeof resolvedImportRowSchema>;
