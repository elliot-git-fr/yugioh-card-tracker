export type OcrCandidate = {
  text: string;
  normalizedText: string;
  confidence: number;
  region: string;
  preprocessing: string;
};

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 60;
const MIN_LETTER_RATIO = 0.4;
// Card copyright/legal lines ("©2020 KONAMI...", "YU-GI-OH! is a trademark...")
// sometimes get OCR'd instead of the name banner — reject them outright.
const COPYRIGHT_PATTERN = /konami|all rights reserved|\btrademark\b|\bregistered\b/i;
// 5+ identical characters in a row is never a real card name — a reliable
// signature of OCR noise (e.g. "IIIII", "-----").
const REPEATED_CHAR_PATTERN = /(.)\1{4,}/;

/**
 * Business-logic validation on top of raw Tesseract confidence (Phase 10):
 * confidence alone doesn't catch a confidently-misread copyright line or a
 * string of repeated noise characters.
 */
export function isPlausibleNameCandidate(normalizedText: string): boolean {
  if (normalizedText.length < MIN_NAME_LENGTH || normalizedText.length > MAX_NAME_LENGTH) return false;
  if (/^[0-9\s'-]+$/.test(normalizedText)) return false; // digits/punctuation only, no letters at all
  if (COPYRIGHT_PATTERN.test(normalizedText)) return false;
  if (REPEATED_CHAR_PATTERN.test(normalizedText)) return false;

  const letterCount = (normalizedText.match(/[a-z]/gi) ?? []).length;
  if (letterCount / normalizedText.length < MIN_LETTER_RATIO) return false;

  return true;
}

/** Keeps the top `limit` plausible candidates, highest confidence first — never lets a higher-confidence but implausible OCR read crowd out a lower-confidence but sane one. */
export function selectTopCandidates(candidates: OcrCandidate[], limit: number, isPlausible: (normalizedText: string) => boolean): OcrCandidate[] {
  return candidates
    .filter((c) => isPlausible(c.normalizedText))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, limit);
}
