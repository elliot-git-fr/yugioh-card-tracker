import { normalizeCardName } from "@/lib/scanner/matching/normalize";
import { extractSetCode } from "@/lib/scanner/matching/extract-set-code";
import { shouldEarlyExit, type EarlyExitPolicy } from "./early-exit";
import { isPlausibleNameCandidate, selectTopCandidates, type OcrCandidate } from "./ocr-candidate";
import { pickBestOcrResult } from "./pick-best-result";
import { preprocessForOcr, type OcrVariant } from "./preprocess";
import { CODE_REGION_VARIANTS, NAME_REGION_VARIANTS, extractRegion, type RegionPct } from "./regions";
import type { CardRecognition, CardRecognitionEngine, OcrAttempt, RecognizeCardOptions } from "./types";

const CODE_CHAR_WHITELIST = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-";
const BASE_VARIANTS: OcrVariant[] = ["enhanced", "binarized"];
/**
 * The set-code field never exits early (see early-exit.ts) — a wrong zone
 * can read confidently but wrongly, and the code is the primary signal the
 * matcher resolves on, so every zone/variant is always tried in full.
 *
 * The name field may still stop early, but only once at least two name
 * zones have been fully tested, and only when the text also passes the same
 * business-plausibility check used to keep/reject candidates below — a bare
 * confidence number isn't enough on its own to trust a single early zone.
 */
const NAME_EARLY_EXIT_CONFIDENCE = 92;
const NAME_EARLY_EXIT_MIN_ZONES_TESTED = 2;
/** Below this mean luma, also try the "inverted" preprocessing pass (light text on a dark card background). */
const DARK_BACKGROUND_BRIGHTNESS = 100;
const MAX_CANDIDATES_PER_FIELD = 3;

type TesseractModule = typeof import("tesseract.js");
type TesseractWorker = Awaited<ReturnType<TesseractModule["createWorker"]>>;
type ReadyEngine = { worker: TesseractWorker; psm: TesseractModule["PSM"] };

function firstNonEmptyLine(text: string): string {
  return (
    text
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? ""
  );
}

function averageBrightness(canvas: HTMLCanvasElement): number {
  const ctx = canvas.getContext("2d");
  if (!ctx) return 128;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  return sum / (data.length / 4);
}

/**
 * Tesseract.js-backed card recognition (client-side, no server round-trip
 * for the image — fully local and free). Loads eng+fra once and reuses the
 * worker across scans — creating a fresh worker per call would reload the
 * wasm/traineddata every time, which takes several seconds. Tries several
 * name-zone and code-zone y-ranges and preprocessing variants, since no
 * single crop/recipe reads every card reliably — the code field always
 * tries every zone/variant (it's the matcher's priority signal), the name
 * field can stop early only once several zones are already covered and the
 * text is business-plausible (see early-exit.ts) — and keeps up to 3
 * business-logic-validated candidates per field for the matching action to
 * try (Phase 10/11).
 */
class TesseractCardRecognitionEngine implements CardRecognitionEngine {
  #ready: Promise<ReadyEngine> | null = null;

  #ensureReady(): Promise<ReadyEngine> {
    if (!this.#ready) {
      this.#ready = (async () => {
        const { createWorker, PSM } = await import("tesseract.js");
        const worker = await createWorker(["eng", "fra"]);
        return { worker, psm: PSM };
      })();
    }
    return this.#ready;
  }

  async #runVariant(canvas: HTMLCanvasElement, variant: OcrVariant, charWhitelist: string | undefined, psm: TesseractModule["PSM"], worker: TesseractWorker, label: string): Promise<OcrAttempt> {
    const processed = preprocessForOcr(canvas, variant);
    await worker.setParameters({ tessedit_pageseg_mode: psm.SINGLE_LINE, tessedit_char_whitelist: charWhitelist ?? "" });
    const { data } = await worker.recognize(processed);
    return { label, canvas: processed, text: data.text.trim(), confidence: data.confidence };
  }

  async #recognizeZones(
    canvases: { label: string; canvas: HTMLCanvasElement }[],
    charWhitelist: string | undefined,
    earlyExit: EarlyExitPolicy,
    debug: boolean,
  ): Promise<OcrAttempt[]> {
    const { worker, psm } = await this.#ensureReady();
    const attempts: OcrAttempt[] = [];

    for (let zoneIndex = 0; zoneIndex < canvases.length; zoneIndex++) {
      const { label, canvas } = canvases[zoneIndex];
      const dark = averageBrightness(canvas) < DARK_BACKGROUND_BRIGHTNESS;
      const variants: OcrVariant[] = dark ? [...BASE_VARIANTS, "inverted"] : BASE_VARIANTS;

      for (const variant of variants) {
        // Sequential: all zones/variants share one worker, and
        // setParameters()+recognize() must not interleave across calls.
        const attempt = await this.#runVariant(canvas, variant, charWhitelist, psm, worker, `${label}-${variant}`);
        attempts.push(attempt);
        if (debug) {
          console.debug("[ocr] attempt", {
            label: attempt.label,
            zoneIndex,
            preprocessing: variant,
            text: attempt.text,
            confidence: Math.round(attempt.confidence),
          });
        }
        if (shouldEarlyExit(earlyExit, zoneIndex, attempt.confidence, attempt.text)) {
          if (debug) console.debug("[ocr] early-exit", { label: attempt.label, confidence: Math.round(attempt.confidence) });
          return attempts;
        }
      }
    }
    return attempts;
  }

  async recognizeCard(cardImage: HTMLCanvasElement, options?: RecognizeCardOptions): Promise<CardRecognition> {
    const debug = !!options?.debug;
    const nameCanvases = NAME_REGION_VARIANTS.map((region: RegionPct) => ({
      label: `name-${region.name}`,
      canvas: extractRegion(cardImage, region),
    }));
    const codeCanvases = CODE_REGION_VARIANTS.map((region: RegionPct) => ({
      label: `code-${region.name}`,
      canvas: extractRegion(cardImage, region),
    }));

    const nameEarlyExit: EarlyExitPolicy = {
      minConfidence: NAME_EARLY_EXIT_CONFIDENCE,
      minZonesTested: NAME_EARLY_EXIT_MIN_ZONES_TESTED,
      isValid: (rawText) => isPlausibleNameCandidate(normalizeCardName(firstNonEmptyLine(rawText))),
    };

    const nameAttempts = await this.#recognizeZones(nameCanvases, undefined, nameEarlyExit, debug);
    // Never exits early: a wrong zone can read confidently but wrongly, and
    // the code is the matcher's priority signal — every zone/variant is
    // always tried so a missed real code isn't silently dropped.
    const codeAttempts = await this.#recognizeZones(codeCanvases, CODE_CHAR_WHITELIST, null, debug);

    // Attempt labels are built as `${zoneLabel}-${variant}` in #runVariant,
    // and zoneLabel itself is always "name-<zoneName>"/"code-<zoneName>"
    // (one hyphen, zone names are camelCase with no hyphens of their own)
    // — so splitting on "-" always yields exactly [kind, zoneName, variant].
    function splitLabel(label: string): { region: string; preprocessing: string } {
      const [kind, zone, ...variantParts] = label.split("-");
      return { region: `${kind}-${zone}`, preprocessing: variantParts.join("-") };
    }

    const nameOcrCandidates: OcrCandidate[] = nameAttempts.map((attempt) => {
      const line = firstNonEmptyLine(attempt.text);
      return { text: line, normalizedText: normalizeCardName(line), confidence: attempt.confidence, ...splitLabel(attempt.label) };
    });
    const rawCodeCandidates: OcrCandidate[] = codeAttempts.map((attempt) => ({
      text: attempt.text,
      normalizedText: extractSetCode(attempt.text) ?? "",
      confidence: attempt.confidence,
      ...splitLabel(attempt.label),
    }));
    const codeOcrCandidates = rawCodeCandidates.filter((c) => c.normalizedText.length > 0);

    if (debug) {
      for (const c of nameOcrCandidates) {
        const kept = isPlausibleNameCandidate(c.normalizedText);
        console.debug("[ocr] name-candidate", {
          region: c.region,
          preprocessing: c.preprocessing,
          text: c.text,
          normalizedText: c.normalizedText,
          confidence: Math.round(c.confidence),
          kept,
          reason: kept ? undefined : "failed business plausibility check (length/copyright line/repeated char/letter ratio)",
        });
      }
      for (const c of rawCodeCandidates) {
        const kept = c.normalizedText.length > 0;
        console.debug("[ocr] code-candidate", {
          region: c.region,
          preprocessing: c.preprocessing,
          text: c.text,
          normalizedText: kept ? c.normalizedText : undefined,
          confidence: Math.round(c.confidence),
          kept,
          reason: kept ? undefined : "no set-code shape found (extractSetCode regex)",
        });
      }
    }

    const nameCandidates = selectTopCandidates(nameOcrCandidates, MAX_CANDIDATES_PER_FIELD, isPlausibleNameCandidate);
    const codeCandidates = selectTopCandidates(codeOcrCandidates, MAX_CANDIDATES_PER_FIELD, (text) => text.length > 0);

    const bestName = pickBestOcrResult(nameAttempts);
    const bestCode = pickBestOcrResult(codeAttempts);
    const rawName = bestName ? firstNonEmptyLine(bestName.text) : "";

    const recognition: CardRecognition = {
      rawName,
      normalizedName: normalizeCardName(rawName),
      setCode: bestCode ? extractSetCode(bestCode.text) : null,
      nameConfidence: bestName?.confidence ?? 0,
      codeConfidence: bestCode?.confidence ?? 0,
      nameCandidates,
      codeCandidates,
    };

    if (options?.debug) {
      recognition.debug = {
        cardCanvas: cardImage,
        nameCanvas: nameCanvases[0].canvas,
        codeCanvas: codeCanvases[0].canvas,
        nameAttempts,
        codeAttempts,
      };
    }

    return recognition;
  }

  async terminate() {
    if (!this.#ready) return;
    const { worker } = await this.#ready;
    await worker.terminate();
    this.#ready = null;
  }
}

export const tesseractCardRecognitionEngine = new TesseractCardRecognitionEngine();
