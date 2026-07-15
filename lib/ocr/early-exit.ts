/**
 * Decides whether OCR can stop trying more zone/preprocessing combinations
 * for a field. `null` never exits early — used for the set-code field, where
 * a single missed zone can silently drop the only reliable auto-match
 * signal, so every zone/variant is always tried. For the name field, a
 * policy allows an early stop, but only once at least `minZonesTested` name
 * zones have already been fully attempted (a confident-but-wrong read on the
 * very first zone must not short-circuit the rest), and only when the text
 * itself passes a business-plausibility check (`isValid`), not confidence
 * alone.
 */
export type EarlyExitPolicy = {
  minConfidence: number;
  minZonesTested: number;
  isValid: (rawText: string) => boolean;
} | null;

/** `zoneIndex` is 0-based — the zone currently being attempted. */
export function shouldEarlyExit(policy: EarlyExitPolicy, zoneIndex: number, confidence: number, rawText: string): boolean {
  if (!policy) return false;
  if (zoneIndex < policy.minZonesTested) return false;
  if (confidence < policy.minConfidence) return false;
  return policy.isValid(rawText);
}
