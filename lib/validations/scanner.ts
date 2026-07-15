import { z } from "zod";

export const scannerSearchSchema = z.object({
  query: z.string().trim().min(1).max(200),
});

export type ScannerSearchInput = z.infer<typeof scannerSearchSchema>;

export const matchScannedCardSchema = z.object({
  nameCandidates: z.array(z.string().trim().max(200)).max(3).default([]),
  codeCandidates: z.array(z.string().trim().max(30)).max(3).default([]),
});

export type MatchScannedCardInput = z.infer<typeof matchScannedCardSchema>;

export const searchByCodeSchema = z.object({
  code: z.string().trim().min(2).max(30),
});

export type SearchByCodeInput = z.infer<typeof searchByCodeSchema>;
