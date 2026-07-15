/**
 * Extracts a Yu-Gi-Oh! set code (e.g. "LOB-EN001", "RA01-FR001", "MP23-EN250")
 * from raw OCR text of the card's bottom-right print-code zone.
 *
 * Set codes are a narrow, well-defined format — set prefix, hyphen, 2-letter
 * language code, then a numeric suffix (occasionally with a trailing letter
 * for alternate arts). Unlike card names, blind O/0 and I/1 correction is
 * safe here because we only apply it inside the numeric suffix once the
 * surrounding shape already matches a set code, not across arbitrary text.
 */
export function extractSetCode(raw: string): string | null {
  // Replace (rather than drop) noise characters so unrelated words don't
  // fuse directly onto the real code and get swallowed into the prefix.
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9-]/g, " ");
  // Language segment is fixed at 2 letters (EN/FR/DE/...) — real set codes
  // never vary this, and leaving it greedy risks eating digits OCR'd as
  // letters (e.g. "ENOO1" reading O as part of the language instead of 0).
  const match = cleaned.match(/([A-Z0-9]{2,6})-([A-Z]{2})([A-Z0-9]{2,4})/);
  if (!match) return null;

  const [, prefix, lang, tail] = match;
  const numericPart = tail.replace(/O/g, "0").replace(/I/g, "1");
  if (!/^[0-9]{1,4}[A-Z]?$/.test(numericPart)) return null;

  return `${prefix}-${lang}${numericPart}`;
}
