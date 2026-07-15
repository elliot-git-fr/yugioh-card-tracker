/**
 * Normalizes OCR'd card-name text for comparison against the catalogue.
 * Deliberately conservative: only fixes noise that's unambiguous regardless
 * of context (accents, typographic punctuation, stray symbols). Digit/letter
 * confusions (0/O, 1/I) are NOT corrected here because applying them blindly
 * across an entire name corrupts legitimate cards (e.g. "Slot Machine",
 * numbers in "Number 39: Utopia"). The one exception is a bare `|`, which is
 * never a real character in a card name and is only ever an OCR misread of
 * "l" or "I" — safe to fold when it sits between two letters.
 */
export function normalizeCardName(input: string): string {
  let text = input.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  text = text.toLowerCase();

  // Typographic punctuation -> ASCII equivalents.
  text = text.replace(/[‘’‚‛]/g, "'");
  text = text.replace(/[“”„‟]/g, '"');
  text = text.replace(/[–—]/g, "-");

  // `|` between two letters is an OCR misread of "l", never a real glyph.
  text = text.replace(/(?<=[a-z])\|(?=[a-z])/g, "l");
  text = text.replace(/\|/g, "");

  // Drop anything that isn't a letter, digit, space, apostrophe or hyphen —
  // stray OCR noise (box-drawing artifacts, punctuation smears, etc).
  text = text.replace(/[^a-z0-9' -]/g, " ");

  text = text.replace(/\s*-\s*/g, "-");
  text = text.replace(/\s+/g, " ").trim();

  return text;
}
