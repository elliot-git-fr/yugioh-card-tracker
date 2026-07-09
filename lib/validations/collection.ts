import { z } from "zod";

export const CARD_CONDITIONS = [
  "mint",
  "near_mint",
  "excellent",
  "good",
  "light_played",
  "played",
  "poor",
] as const;

export const CARD_LANGUAGES = ["en", "fr", "de", "it", "es", "pt", "ja", "ko"] as const;

export const addCardToCollectionSchema = z.object({
  cardId: z.string().uuid(),
  cardPrintId: z.string().uuid().nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(999),
  condition: z.enum(CARD_CONDITIONS).default("near_mint"),
  language: z.enum(CARD_LANGUAGES).default("en"),
  isFirstEdition: z.coerce.boolean().default(false),
  isFoil: z.coerce.boolean().default(false),
  purchasePrice: z.coerce.number().min(0).max(1_000_000).nullable().optional(),
  storageLocation: z.string().trim().max(200).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const updateQuantitySchema = z.object({
  entryId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(999),
});

export const deleteEntrySchema = z.object({
  entryId: z.string().uuid(),
});

export const collectionQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  setName: z.string().trim().max(200).optional(),
  rarity: z.string().trim().max(50).optional(),
  type: z.string().trim().max(50).optional(),
  archetype: z.string().trim().max(100).optional(),
  sortBy: z.enum(["name", "price", "rarity", "createdAt"]).default("createdAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(100).default(25),
});

export type CollectionQuery = z.infer<typeof collectionQuerySchema>;
