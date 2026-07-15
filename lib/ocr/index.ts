import { tesseractCardRecognitionEngine } from "./tesseract-engine";
import type { CardRecognition, RecognizeCardOptions } from "./types";

/**
 * Single entry point for card recognition. Components/hooks must only
 * import from here — never from tesseract.js or ./tesseract-engine directly
 * — so the active engine can be swapped without touching a single call
 * site. 100% local (Tesseract.js), no network call of any kind.
 */
export async function recognizeCard(cardImage: HTMLCanvasElement, options?: RecognizeCardOptions): Promise<CardRecognition> {
  return tesseractCardRecognitionEngine.recognizeCard(cardImage, options);
}

export type { CardRecognition, OcrAttempt, RecognitionDebugInfo, RecognizeCardOptions } from "./types";
export type { OcrCandidate } from "./ocr-candidate";
