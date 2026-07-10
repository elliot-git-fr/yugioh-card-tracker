import { z } from "zod";

export const catalogueQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  type: z.string().trim().max(50).optional(),
  frameType: z.string().trim().max(50).optional(),
  attribute: z.string().trim().max(20).optional(),
  race: z.string().trim().max(50).optional(),
  archetype: z.string().trim().max(100).optional(),
  level: z.coerce.number().int().min(0).max(13).optional(),
  atkMin: z.coerce.number().int().min(0).optional(),
  atkMax: z.coerce.number().int().min(0).optional(),
  defMin: z.coerce.number().int().min(0).optional(),
  defMax: z.coerce.number().int().min(0).optional(),
  setName: z.string().trim().max(200).optional(),
  rarity: z.string().trim().max(50).optional(),
  owned: z.enum(["all", "owned", "missing"]).default("all"),
  sortBy: z.enum(["name", "releaseDate", "atk", "recentlyAdded"]).default("name"),
  sortDir: z.enum(["asc", "desc"]).default("asc"),
  view: z.enum(["grid", "list"]).default("grid"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(12).max(100).default(24),
});

export type CatalogueQuery = z.infer<typeof catalogueQuerySchema>;
