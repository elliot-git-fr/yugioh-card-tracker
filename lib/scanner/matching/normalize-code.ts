/**
 * Canonicalizes an already-isolated set-code candidate (as opposed to
 * extract-set-code.ts, which *locates* a plausible code inside noisy raw
 * OCR text). Safe to strip whitespace entirely here since there's no
 * surrounding prose to accidentally fuse words into.
 */
export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[‐‑‒–—―−]/g, "-") // unicode dash variants -> ASCII hyphen
    .replace(/\s+/g, "")
    .replace(/[^A-Z0-9-]/g, "");
}

/** Strips a single trailing alternate-art letter (e.g. "LODT-EN000A" -> "LODT-EN000") for the "normalized" (non-exact) code match tier. */
export function stripTrailingLetter(code: string): string {
  return code.replace(/[A-Z]$/, "");
}
