"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { recognizeCard } from "@/lib/ocr";
import { matchScannedCardAction, searchCardByCodeAction, searchCardsFromScanAction, type ScannedCatalogCard } from "@/lib/actions/scanner";
import { hashCanvas } from "@/lib/scanner/dedupe/perceptual-hash";
import { isDuplicateScan, type ScanFingerprint } from "@/lib/scanner/dedupe/should-skip-duplicate";
import {
  addQueueItem,
  correctQueueItem,
  removeQueueItem,
  totalRecognizedQuantity,
  updateQueueItemQuantity,
  type QueueItem,
  type QueueItemStatus,
} from "@/lib/scanner/queue/queue-reducer";
import { ScanGate, type FrameSample, type ScannerPhase } from "@/lib/scanner/stability/scan-gate";
import { computeBrightness, computeCenterBackgroundContrast, computeFrameDifference, computeSharpness } from "@/lib/scanner/stability/frame-metrics";
import { sampleFrame } from "@/lib/scanner/stability/sample-frame";
import { OPENCV_ENABLED } from "@/lib/scanner/opencv/feature-flag";
import { detectCardQuad } from "@/lib/scanner/opencv/detect-card-quad";
import { rectifyCard, RECTIFIED_WIDTH, RECTIFIED_HEIGHT } from "@/lib/scanner/opencv/rectify-card";
import { blobToCanvas, canvasToBlob, centralCropFallback } from "@/lib/scanner/opencv/canvas-utils";
import { withTimeout } from "@/lib/scanner/with-timeout";
import type { CardDetectionResult, RectifiedCardResult } from "@/lib/scanner/opencv/types";
import type { ScanDebugEntry } from "@/lib/scanner/debug-types";
import type { CameraStatus } from "@/hooks/use-camera";

const SAMPLE_INTERVAL_MS = 300;
export const DEBUG_AVAILABLE = process.env.NODE_ENV !== "production";
/**
 * OpenCV detection/rectification is opt-in (see feature-flag.ts) and, even
 * when opted in locally, is force-disabled in production regardless — the
 * default scanner flow feeds the plain central crop straight to Tesseract.
 */
const OPENCV_ACTIVE = OPENCV_ENABLED && DEBUG_AVAILABLE;
/** Per-stage safety nets — none of these steps may ever hang the scan past these bounds (see lib/scanner/with-timeout.ts). */
const DETECTION_TIMEOUT_MS = 20000;
const RECTIFICATION_TIMEOUT_MS = 20000;
/** OCR must be strict: a stuck/slow Tesseract pass drops straight to manual correction (Phase 7) instead of leaving the UI stuck. */
const OCR_TIMEOUT_MS = 12000;

/** Yields one frame back to the browser so status text actually paints before a heavy synchronous call runs, and so the main thread isn't hogged continuously across stages. */
function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

type FrameRect = { left: number; top: number; width: number; height: number };

/** Sub-steps shown to the user while `phase === "analyzing"` — "detecting"/"rectifying" only ever occur when OPENCV_ACTIVE; the default flow only ever sets "reading"/"matching". */
export type AnalysisStep = "detecting" | "rectifying" | "reading" | "matching" | null;

function resolutionReasonFor(candidates: { score: number }[], resolvedCardId: string | null): string {
  if (candidates.length === 0) return "Aucun candidat trouvé (nom/code OCR trop dégradés pour toute correspondance, ou signaux trop faibles pour être fiables).";
  if (resolvedCardId) {
    const [best, second] = candidates;
    return second
      ? `Résolu automatiquement — score ${best.score} vs ${second.score} au 2e candidat.`
      : `Résolu automatiquement — seul candidat, score ${best.score}.`;
  }
  const [best, second] = candidates;
  return `Ambigu — meilleur score ${best.score}${second ? `, écart insuffisant avec le 2e (${second.score})` : " (sous le seuil de résolution)"}.`;
}

async function buildOcrCanvas(canvas: HTMLCanvasElement): Promise<{
  ocrCanvas: HTMLCanvasElement;
  detection: CardDetectionResult | null;
  rectification: RectifiedCardResult | null;
}> {
  if (!OPENCV_ACTIVE) return { ocrCanvas: canvas, detection: null, rectification: null };

  console.info("[opencv] detect-start");
  let detection: CardDetectionResult | null = null;
  try {
    detection = await withTimeout(detectCardQuad(canvas, { debug: DEBUG_AVAILABLE }), DETECTION_TIMEOUT_MS, "card detection");
  } catch (err) {
    console.error("[opencv] failed", { name: (err as Error)?.name, message: (err as Error)?.message, stage: "detect" });
  }
  console.info("[opencv] detect-end", { found: !!detection?.quad });

  console.info("[opencv] warp-start");
  let rectification: RectifiedCardResult;
  try {
    rectification = await withTimeout(
      rectifyCard(canvas, detection?.quad ?? null, detection?.score ?? null),
      RECTIFICATION_TIMEOUT_MS,
      "card rectification",
    );
  } catch (err) {
    console.error("[opencv] failed", { name: (err as Error)?.name, message: (err as Error)?.message, stage: "rectify" });
    console.info("[opencv] fallback-used");
    const fallbackCanvas = centralCropFallback(canvas, RECTIFIED_WIDTH, RECTIFIED_HEIGHT);
    rectification = { image: await canvasToBlob(fallbackCanvas), corners: [], confidence: 0, usedFallback: true };
  }
  console.info("[opencv] warp-end", { usedFallback: rectification.usedFallback });

  return { ocrCanvas: await blobToCanvas(rectification.image), detection, rectification };
}

/** 100% local card scanner: no network recognition of any kind — see lib/ocr for the Tesseract-based crop/zone/preprocessing pipeline. */
export function useContinuousScanner({
  videoRef,
  frameRef,
  cameraStatus,
  capture,
  resumeVideo,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  frameRef: RefObject<HTMLDivElement | null>;
  cameraStatus: CameraStatus;
  capture: (frameRect?: FrameRect) => HTMLCanvasElement | null;
  /** Re-attaches the existing MediaStream to the video element without ever calling getUserMedia again — see hooks/use-camera.ts. */
  resumeVideo: () => Promise<void>;
}) {
  const [phase, setPhase] = useState<ScannerPhase>("idle");
  const [analysisStep, setAnalysisStep] = useState<AnalysisStep>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [autoScanEnabled, setAutoScanEnabled] = useState(true);
  const [duplicateFeedbackAt, setDuplicateFeedbackAt] = useState<number | null>(null);
  const [debugEntry, setDebugEntry] = useState<ScanDebugEntry | null>(null);
  /** Set whenever a scan doesn't cleanly resolve — the UI opens manual correction immediately for this item instead of leaving it silently queued (Phase 2/"flux simple"). */
  const [needsCorrectionId, setNeedsCorrectionId] = useState<string | null>(null);

  const gateRef = useRef(new ScanGate());
  const analysisInFlightRef = useRef(false);
  const autoScanEnabledRef = useRef(true);
  const lastFingerprintRef = useRef<ScanFingerprint | null>(null);
  const previousFrameRef = useRef<ReturnType<typeof sampleFrame>>(null);
  const generationRef = useRef(0);

  useEffect(() => {
    autoScanEnabledRef.current = autoScanEnabled;
  }, [autoScanEnabled]);

  const abortAndReset = useCallback(
    (nextPhase: ScannerPhase) => {
      analysisInFlightRef.current = false;
      gateRef.current.cancelPendingScan();
      setPhase(nextPhase);
      void resumeVideo();
    },
    [resumeVideo],
  );

  const runCaptureAndAnalyze = useCallback(
    async (manual: boolean) => {
      if (analysisInFlightRef.current) return;
      analysisInFlightRef.current = true;
      const generation = ++generationRef.current;
      const isStale = () => generation !== generationRef.current;

      setPhase("analyzing");
      const frameRect = frameRef.current?.getBoundingClientRect();
      const canvas = capture(frameRect);
      if (!canvas) {
        abortAndReset("camera-ready");
        return;
      }
      console.info("[scanner] capture", { width: canvas.width, height: canvas.height, manual });

      try {
        setAnalysisStep(OPENCV_ACTIVE ? "detecting" : "reading");
        await yieldToBrowser();
        const { ocrCanvas, detection, rectification } = await buildOcrCanvas(canvas);
        if (isStale()) return;

        setAnalysisStep("reading");
        await yieldToBrowser();
        let recognition: Awaited<ReturnType<typeof recognizeCard>> | null = null;
        try {
          recognition = await withTimeout(recognizeCard(ocrCanvas, { debug: DEBUG_AVAILABLE }), OCR_TIMEOUT_MS, "OCR");
        } catch (err) {
          console.error("[scanner] ocr-error", { name: (err as Error)?.name, message: (err as Error)?.message });
        }
        if (isStale()) return;

        if (!recognition) {
          // OCR failed or timed out — never block the scan (Phase 7): queue
          // a plain "failed" item and open manual correction immediately.
          const item: QueueItem = {
            id: crypto.randomUUID(),
            status: "failed",
            card: null,
            candidates: [],
            rawName: "",
            quantity: 1,
            thumbnailDataUrl: canvas.toDataURL("image/jpeg", 0.85),
          };
          setQueue((q) => addQueueItem(q, item));
          setNeedsCorrectionId(item.id);
          setAutoScanEnabled(false);
          setPhase("matched");
          return;
        }

        console.info("[scanner] card-crop", { width: ocrCanvas.width, height: ocrCanvas.height, usedFallback: rectification?.usedFallback ?? false });
        console.info("[scanner] name-ocr", {
          rawName: recognition.rawName,
          normalizedName: recognition.normalizedName,
          nameConfidence: recognition.nameConfidence,
          candidates: recognition.nameCandidates.map((c) => ({
            text: c.text,
            normalizedText: c.normalizedText,
            confidence: c.confidence,
            region: c.region,
            preprocessing: c.preprocessing,
          })),
        });
        console.info("[scanner] code-ocr", {
          setCode: recognition.setCode,
          codeConfidence: recognition.codeConfidence,
          candidates: recognition.codeCandidates.map((c) => ({
            text: c.text,
            normalizedText: c.normalizedText,
            confidence: c.confidence,
            region: c.region,
            preprocessing: c.preprocessing,
          })),
        });

        const fingerprint: ScanFingerprint = {
          hash: hashCanvas(canvas),
          normalizedName: recognition.normalizedName,
          timestamp: performance.now(),
        };
        if (isDuplicateScan(lastFingerprintRef.current, fingerprint)) {
          console.info("[scanner] duplicate-skip", { rawName: recognition.rawName });
          setDuplicateFeedbackAt(Date.now());
          analysisInFlightRef.current = false;
          setPhase("queued");
          return;
        }
        lastFingerprintRef.current = fingerprint;

        setAnalysisStep("matching");
        const matchResult = await matchScannedCardAction({
          nameCandidates: recognition.nameCandidates.map((c) => c.normalizedText),
          codeCandidates: recognition.codeCandidates.map((c) => c.normalizedText),
        });
        if (isStale()) return;
        console.info("[scanner] matching-candidates", {
          candidateCount: matchResult.candidates.length,
          scores: matchResult.candidates.map((c) => c.score),
        });
        const [bestCandidate, secondCandidate] = matchResult.candidates;
        console.info("[scanner] resolution", {
          resolvedCardId: matchResult.resolvedCardId,
          ambiguous: matchResult.ambiguous,
          bestScore: bestCandidate?.score ?? null,
          secondScore: secondCandidate?.score ?? null,
          margin: bestCandidate && secondCandidate ? bestCandidate.score - secondCandidate.score : null,
        });

        const resolvedCandidate = matchResult.resolvedCardId
          ? matchResult.candidates.find((c) => c.card.id === matchResult.resolvedCardId)
          : undefined;
        const status: QueueItemStatus = resolvedCandidate ? "recognized" : matchResult.candidates.length > 0 ? "ambiguous" : "failed";

        const item: QueueItem = {
          id: crypto.randomUUID(),
          status,
          card: resolvedCandidate?.card ?? null,
          candidates: matchResult.candidates,
          rawName: recognition.rawName,
          quantity: 1,
          thumbnailDataUrl: ocrCanvas.toDataURL("image/jpeg", 0.85),
        };
        setQueue((q) => addQueueItem(q, item));
        setPhase("matched");

        if (status !== "recognized") {
          // Never leave a bad guess silently queued — open correction right away.
          setNeedsCorrectionId(item.id);
          setAutoScanEnabled(false);
        }

        if (DEBUG_AVAILABLE) {
          setDebugEntry({
            timestamp: Date.now(),
            capturedCanvas: canvas,
            detection,
            rectification,
            rectifiedCanvas: OPENCV_ACTIVE ? ocrCanvas : null,
            recognition,
            candidates: matchResult.candidates,
            resolvedCardId: matchResult.resolvedCardId,
            ambiguous: matchResult.ambiguous,
            resolutionReason: resolutionReasonFor(matchResult.candidates, matchResult.resolvedCardId),
          });
        }
      } catch (err) {
        if (isStale()) return;
        console.error("[scanner] error", err);
        abortAndReset("error");
        return;
      } finally {
        analysisInFlightRef.current = false;
        setAnalysisStep(null);
        // Never re-request getUserMedia here — just make sure the same
        // stream is still attached and playing before going back to
        // detecting-stability (the black-screen-after-a-scan fix).
        void resumeVideo();
      }
    },
    [capture, frameRef, resumeVideo, abortAndReset],
  );

  // Lightweight sampling loop: small downscaled frame, cheap metrics, no
  // Tesseract — full analysis only runs once the gate actually triggers (or
  // the manual capture button is used).
  useEffect(() => {
    if (cameraStatus !== "ready") return;
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    function tick() {
      if (cancelled) return;
      const video = videoRef.current;
      const frameEl = frameRef.current;

      if (video && frameEl && autoScanEnabledRef.current && !analysisInFlightRef.current) {
        const frame = sampleFrame(video, frameEl.getBoundingClientRect());
        if (frame) {
          const now = performance.now();
          const sample: FrameSample = {
            timestamp: now,
            brightness: computeBrightness(frame),
            sharpness: computeSharpness(frame),
            centerContrast: computeCenterBackgroundContrast(frame),
            diffFromPrevious: previousFrameRef.current ? computeFrameDifference(previousFrameRef.current, frame) : 0,
          };
          previousFrameRef.current = frame;

          const decision = gateRef.current.evaluate(sample);
          setPhase((current) => (current === "analyzing" ? current : decision.phase));

          if (decision.shouldCapture) {
            gateRef.current.notifyScanStarted(now);
            void runCaptureAndAnalyze(false);
          }
        }
      }

      timeoutId = setTimeout(tick, SAMPLE_INTERVAL_MS);
    }

    timeoutId = setTimeout(tick, SAMPLE_INTERVAL_MS);
    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [cameraStatus, videoRef, frameRef, runCaptureAndAnalyze]);

  const captureManually = useCallback(() => {
    void runCaptureAndAnalyze(true);
  }, [runCaptureAndAnalyze]);

  const cancelAnalysis = useCallback(() => {
    generationRef.current += 1;
    analysisInFlightRef.current = false;
    gateRef.current.cancelPendingScan();
    setPhase("camera-ready");
    void resumeVideo();
  }, [resumeVideo]);

  const removeItem = useCallback((id: string) => setQueue((q) => removeQueueItem(q, id)), []);
  const updateQuantity = useCallback((id: string, quantity: number) => setQueue((q) => updateQueueItemQuantity(q, id, quantity)), []);
  const correctItem = useCallback((id: string, card: ScannedCatalogCard) => setQueue((q) => correctQueueItem(q, id, card)), []);
  const searchManually = useCallback((query: string) => searchCardsFromScanAction({ query }), []);
  const searchByCode = useCallback((code: string) => searchCardByCodeAction({ code }), []);
  const clearQueue = useCallback(() => setQueue([]), []);
  const acknowledgeNeedsCorrection = useCallback(() => setNeedsCorrectionId(null), []);

  return {
    phase,
    analysisStep,
    queue,
    totalRecognizedQuantity: totalRecognizedQuantity(queue),
    autoScanEnabled,
    setAutoScanEnabled,
    duplicateFeedbackAt,
    debugEntry,
    needsCorrectionId,
    acknowledgeNeedsCorrection,
    captureManually,
    cancelAnalysis,
    removeItem,
    updateQuantity,
    correctItem,
    searchManually,
    searchByCode,
    clearQueue,
  };
}
