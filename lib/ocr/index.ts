import { tesseractOcrEngine } from "./tesseract-engine";
import type { OcrResult } from "./types";

/**
 * Single entry point for card-name recognition. Components/hooks must only
 * import from here — never from tesseract.js or ./tesseract-engine directly
 * — so the active engine can be swapped (e.g. for an OpenAI Vision-backed
 * one, or a server action) by changing this one file.
 */
export async function extractCardName(image: Blob, options?: { lang?: string }): Promise<OcrResult> {
  return tesseractOcrEngine.extractCardName(image, options);
}

export type { OcrResult } from "./types";
