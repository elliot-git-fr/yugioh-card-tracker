/** Picks the highest-confidence entry — used to choose among several OCR preprocessing/zone attempts. */
export function pickBestOcrResult<T extends { confidence: number }>(results: T[]): T | null {
  if (results.length === 0) return null;
  return results.reduce((best, r) => (r.confidence > best.confidence ? r : best));
}
