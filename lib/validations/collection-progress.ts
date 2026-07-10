import { z } from "zod";

export const setProgressQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  sortBy: z.enum(["name", "percent", "owned", "total"]).default("percent"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type SetProgressQueryInput = z.infer<typeof setProgressQuerySchema>;

export const missingCardsQuerySchema = z.object({
  setName: z.string().trim().min(1).max(200),
  search: z.string().trim().max(200).optional(),
  sortDir: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});

export type MissingCardsQueryInput = z.infer<typeof missingCardsQuerySchema>;
