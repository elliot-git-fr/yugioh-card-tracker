"use server";

import { searchCatalogAction } from "@/lib/actions/collection";
import { scannerSearchSchema } from "@/lib/validations/scanner";

/**
 * Thin scanner-specific wrapper around the existing catalogue search —
 * kept separate (rather than calling searchCatalogAction directly from the
 * scanner hook) so future scan-only concerns (logging recognition accuracy,
 * rate-limiting scan attempts, swapping to a server-side Vision engine) can
 * be added here later without touching the manual "add card" search flow.
 * Delegates entirely to searchCatalogAction — no search logic is duplicated.
 */
export async function searchCardsFromScanAction(rawInput: unknown) {
  const { query } = scannerSearchSchema.parse(rawInput);
  return searchCatalogAction(query);
}
