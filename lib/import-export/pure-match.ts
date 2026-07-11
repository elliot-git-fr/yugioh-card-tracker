// Pure, DB-free matching helpers — deliberately without `server-only` (unlike
// match.ts) so they stay unit-testable in a plain Node/vitest process and,
// in principle, safe to import anywhere.
import type { PrintCandidate } from "./types";

/**
 * Narrows a card's prints down using whatever set/code/rarity hints the row
 * provided. Returns the single matching print, or null if the hints leave
 * more than one candidate (or none at all) — the caller treats that as
 * "ambiguous" and lets the user pick from `prints`.
 */
export function pickPrint(
  prints: PrintCandidate[],
  hints: { setName?: string; setCode?: string; rarity?: string },
): PrintCandidate | null {
  if (prints.length === 0) return null;
  if (prints.length === 1) return prints[0];

  let candidates = prints;
  if (hints.setCode) {
    const byCode = candidates.filter((p) => p.setCode.toLowerCase() === hints.setCode!.trim().toLowerCase());
    if (byCode.length > 0) candidates = byCode;
  }
  if (hints.setName) {
    const byName = candidates.filter((p) => p.setName.toLowerCase() === hints.setName!.trim().toLowerCase());
    if (byName.length > 0) candidates = byName;
  }
  if (hints.rarity) {
    const byRarity = candidates.filter((p) => p.setRarity.toLowerCase() === hints.rarity!.trim().toLowerCase());
    if (byRarity.length > 0) candidates = byRarity;
  }

  return candidates.length === 1 ? candidates[0] : null;
}

export type ExistingEntryKey = {
  cardId: string;
  cardPrintId: string | null;
  language: string;
  condition: string;
};

/**
 * Duplicate rule: same user + same cardId + same cardPrintId + same
 * language + same condition — never a bare name match.
 */
export function duplicateKey(key: ExistingEntryKey): string {
  return [key.cardId, key.cardPrintId ?? "null", key.language, key.condition].join("::");
}
