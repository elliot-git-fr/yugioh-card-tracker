import type { DuplicateStrategy } from "./types";

export type DuplicateAction = "insert" | "skip" | "merge" | "replace";

/**
 * Pure decision: what to do with a row given whether a matching entry
 * already exists (per the cardId+cardPrintId+language+condition rule) and
 * the user's chosen strategy. Extracted so the merge/skip/replace decision
 * itself is unit-testable without a database.
 */
export function decideDuplicateAction(
  existingEntryId: string | undefined,
  strategy: DuplicateStrategy,
): DuplicateAction {
  if (!existingEntryId) return "insert";
  return strategy;
}
