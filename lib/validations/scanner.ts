import { z } from "zod";

export const scannerSearchSchema = z.object({
  query: z.string().trim().min(1).max(200),
});

export type ScannerSearchInput = z.infer<typeof scannerSearchSchema>;
