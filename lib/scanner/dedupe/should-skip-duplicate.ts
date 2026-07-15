import { hammingDistance } from "./perceptual-hash";

export type ScanFingerprint = {
  hash: bigint;
  normalizedName: string;
  timestamp: number;
};

export type DuplicateGuardOptions = {
  /** Out of 64 bits — small distances mean visually near-identical crops. */
  maxHammingDistance: number;
  /** Only guards against duplicates within this window; a deliberate re-scan long after is allowed. */
  windowMs: number;
};

export const DEFAULT_DUPLICATE_GUARD: DuplicateGuardOptions = {
  maxHammingDistance: 8,
  windowMs: 4000,
};

/**
 * Secondary defense against re-adding the same physical card twice. The
 * primary guard is ScanGate's "wait for removal" state; this exists for the
 * edge case where presence detection never reads a clean empty frame
 * between two triggers (e.g. camera jitter). Requires BOTH a near-identical
 * visual hash AND the same recognized name within a short window — either
 * signal alone isn't enough to safely skip a legitimately different card.
 */
export function isDuplicateScan(
  previous: ScanFingerprint | null,
  current: ScanFingerprint,
  options: DuplicateGuardOptions = DEFAULT_DUPLICATE_GUARD,
): boolean {
  if (!previous) return false;
  const elapsed = current.timestamp - previous.timestamp;
  if (elapsed < 0 || elapsed > options.windowMs) return false;

  const sameName = previous.normalizedName.length > 0 && previous.normalizedName === current.normalizedName;
  if (!sameName) return false;

  return hammingDistance(previous.hash, current.hash) <= options.maxHammingDistance;
}
