import type { OcrCandidate } from "./ocr-candidate";

export type OcrAttempt = {
  label: string;
  canvas: HTMLCanvasElement;
  text: string;
  confidence: number;
};

export type RecognitionDebugInfo = {
  cardCanvas: HTMLCanvasElement;
  nameCanvas: HTMLCanvasElement;
  codeCanvas: HTMLCanvasElement;
  nameAttempts: OcrAttempt[];
  codeAttempts: OcrAttempt[];
};

export type CardRecognition = {
  /** Best-pick name/code, for simple display — the matching action uses nameCandidates/codeCandidates instead of trusting only this single pick. */
  rawName: string;
  normalizedName: string;
  setCode: string | null;
  nameConfidence: number;
  codeConfidence: number;
  /** Up to 3 business-logic-validated candidates, best confidence first (Phase 10). */
  nameCandidates: OcrCandidate[];
  codeCandidates: OcrCandidate[];
  debug?: RecognitionDebugInfo;
};

export type RecognizeCardOptions = {
  /** Keeps every attempted crop/variant for the dev-only debug panel — skipped by default since it retains extra canvases. */
  debug?: boolean;
};

/** Local, 100% free card-name/code recognition backend (Tesseract.js). Swappable in lib/ocr/index.ts without touching a single call site. */
export interface CardRecognitionEngine {
  recognizeCard(cardImage: HTMLCanvasElement, options?: RecognizeCardOptions): Promise<CardRecognition>;
}
