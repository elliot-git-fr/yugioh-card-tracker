import type { OcrEngine, OcrResult } from "./types";

// Card names print as a single line of latin text near the top of the card;
// keep the first non-empty line and drop stray OCR noise characters rather
// than trying to parse the full card text block.
function cleanCardName(rawText: string): string {
  const firstLine = rawText
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  return (firstLine ?? "").replace(/[^\p{L}\p{N}\s'",.\-!?]/gu, "").trim();
}

/**
 * Tesseract.js-backed OCR engine (client-side, no server round-trip for the
 * image). The worker is created lazily on first use and reused across
 * scans — creating a fresh worker per call would reload the wasm/traineddata
 * every time, which takes several seconds.
 */
class TesseractOcrEngine implements OcrEngine {
  #worker: Awaited<ReturnType<typeof TesseractOcrEngine.createWorker>> | null = null;
  #initPromise: Promise<void> | null = null;
  #lang: string | null = null;

  private static async createWorker(lang: string) {
    const { createWorker } = await import("tesseract.js");
    return createWorker(lang);
  }

  async #ensureWorker(lang: string) {
    if (this.#worker && this.#lang === lang) return this.#worker;
    await this.terminate();
    this.#initPromise = (async () => {
      this.#worker = await TesseractOcrEngine.createWorker(lang);
      this.#lang = lang;
    })();
    await this.#initPromise;
    return this.#worker!;
  }

  async extractCardName(image: Blob, options?: { lang?: string }): Promise<OcrResult> {
    const lang = options?.lang ?? "eng";
    const worker = await this.#ensureWorker(lang);
    const { data } = await worker.recognize(image);
    return { name: cleanCardName(data.text), confidence: data.confidence };
  }

  async terminate() {
    await this.#worker?.terminate();
    this.#worker = null;
    this.#initPromise = null;
    this.#lang = null;
  }
}

export const tesseractOcrEngine = new TesseractOcrEngine();
