export type OcrResult = {
  name: string;
  confidence: number;
};

/**
 * Any card-name recognition backend (Tesseract.js today, a server action
 * calling OpenAI Vision or another model tomorrow) implements this and can
 * be swapped in lib/ocr/index.ts without touching a single call site.
 */
export interface OcrEngine {
  extractCardName(image: Blob, options?: { lang?: string }): Promise<OcrResult>;
}
