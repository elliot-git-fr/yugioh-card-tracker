"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Bug, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CatalogCard } from "@/components/collection/add-card-form";
import { addScannedCardsAction, type ScannedCatalogCard } from "@/lib/actions/scanner";
import { useCamera } from "@/hooks/use-camera";
import { DEBUG_AVAILABLE, useContinuousScanner } from "@/hooks/use-continuous-scanner";
import { ScannerToolbar } from "./ScannerToolbar";
import { CameraView } from "./CameraView";
import { CaptureOverlay } from "./CaptureOverlay";
import { ScanQueue } from "./ScanQueue";
import { QueueItemCorrection } from "./QueueItemCorrection";
import { DebugPanel } from "./DebugPanel";

/** Locks page scroll and iOS rubber-band bounce while the scanner is mounted, restoring on unmount. */
function useScrollLock() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
    };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    return () => {
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      body.style.overscrollBehavior = prev.bodyOverscroll;
    };
  }, []);
}

type ViewStep = "scanning" | "review" | "done";

export function ScannerView({ defaultLanguage }: { defaultLanguage: string }) {
  const router = useRouter();
  const t = useTranslations("scanner");
  const camera = useCamera();
  const frameRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<ViewStep>("scanning");
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  /** True when correction was opened automatically because a scan failed/was ambiguous (Phase 2) — controls whether leaving it returns to the live scanner or back to the full queue list. */
  const [autoOpenedCorrection, setAutoOpenedCorrection] = useState(false);
  /** Last `scanner.needsCorrectionId` this component has already reacted to — lets the "adjust state during render" below (React's recommended alternative to a setState-in-effect) run exactly once per new id. */
  const [lastHandledCorrectionId, setLastHandledCorrectionId] = useState<string | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [addedCount, setAddedCount] = useState(0);

  const scanner = useContinuousScanner({
    videoRef: camera.videoRef,
    frameRef,
    cameraStatus: camera.status,
    capture: camera.capture,
    resumeVideo: camera.resumeVideo,
  });
  useScrollLock();

  useEffect(() => {
    camera.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scanner.duplicateFeedbackAt !== null) toast.info(t("queue.duplicate"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanner.duplicateFeedbackAt]);

  // "Flux simple": a failed/ambiguous scan opens manual correction
  // immediately instead of silently sitting in the queue — never propose a
  // shaky guess and move on. Adjusted directly during render (React's
  // documented alternative to a setState-in-effect) rather than in a
  // useEffect, since this reacts to a value change rather than synchronizing
  // with an external system.
  if (scanner.needsCorrectionId && scanner.needsCorrectionId !== lastHandledCorrectionId) {
    setLastHandledCorrectionId(scanner.needsCorrectionId);
    setAutoOpenedCorrection(true);
    setCorrectingId(scanner.needsCorrectionId);
    setStep("review");
    scanner.acknowledgeNeedsCorrection();
  }

  const analysisStepText: Record<Exclude<typeof scanner.analysisStep, null>, string> = {
    detecting: t("scanning.detectingCard"),
    rectifying: t("scanning.rectifying"),
    reading: t("scanning.reading"),
    matching: t("scanning.matchingCatalogue"),
  };

  const statusText =
    scanner.phase === "analyzing" && scanner.analysisStep
      ? analysisStepText[scanner.analysisStep]
      : ({
          idle: t("scanning.placeCard"),
          "camera-ready": t("scanning.placeCard"),
          "detecting-stability": t("scanning.holdStill"),
          capturing: t("scanning.capturing"),
          analyzing: t("scanning.analyzing"),
          matched: t("scanning.matched"),
          queued: t("scanning.removeCard"),
          error: t("scanning.error"),
        }[scanner.phase] ?? "");

  function handleClose() {
    camera.stop();
    router.back();
  }

  async function handleAddAll() {
    const recognized = scanner.queue.filter((item) => item.status === "recognized" && item.card);
    if (recognized.length === 0) return;
    setIsSubmitting(true);
    try {
      const result = await addScannedCardsAction({
        items: recognized.map((item) => ({
          cardId: item.card!.id,
          cardPrintId: item.card!.prints[0]?.id ?? null,
          quantity: item.quantity,
          condition: "near_mint",
          language: defaultLanguage,
          isFirstEdition: false,
          isFoil: false,
          purchasePrice: null,
          storageLocation: null,
        })),
      });
      setAddedCount(result.count);
      scanner.clearQueue();
      setStep("done");
    } catch {
      toast.error(t("errors.searchFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  function returnToScanningAfterCorrection() {
    setCorrectingId(null);
    if (autoOpenedCorrection) {
      setAutoOpenedCorrection(false);
      scanner.setAutoScanEnabled(true);
      setStep("scanning");
    }
  }

  function handleSelectCorrection(card: CatalogCard) {
    if (!correctingId) return;
    scanner.correctItem(correctingId, card as ScannedCatalogCard);
    returnToScanningAfterCorrection();
  }

  const correctingItem = correctingId ? scanner.queue.find((i) => i.id === correctingId) : undefined;

  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-black text-white">
      {/* Camera layer stays mounted for the entire /scanner session — never
          conditionally removed based on `step`. Re-mounting a fresh <video>
          element after "review"/"done" was exactly the black-screen bug:
          the MediaStream lives in useCamera's refs regardless of the DOM,
          but nothing re-attached it to a brand new element. Review/done are
          rendered as opaque overlays on top instead of replacing this. */}
      <div className="relative h-full w-full">
        <CameraView videoRef={camera.videoRef} status={camera.status} error={camera.error} onRetry={() => camera.start(camera.facing)}>
          <CaptureOverlay
            frameRef={frameRef}
            phase={scanner.phase}
            statusText={statusText}
            queueCount={scanner.queue.length}
            autoScanEnabled={scanner.autoScanEnabled}
            onToggleAutoScan={() => scanner.setAutoScanEnabled(!scanner.autoScanEnabled)}
            onManualCapture={scanner.captureManually}
            onFlipCamera={() => camera.start(camera.facing === "environment" ? "user" : "environment")}
            captureDisabled={camera.status !== "ready" || scanner.phase === "analyzing"}
          />
        </CameraView>
        {step === "scanning" ? (
          <>
            <ScannerToolbar
              onClose={handleClose}
              overlay
              title={scanner.queue.length > 0 ? t("queue.counter", { count: scanner.queue.length }) : undefined}
            />
            {scanner.queue.length > 0 ? (
              <div className="pointer-events-none absolute inset-x-0 bottom-28 flex justify-center">
                <Button className="pointer-events-auto" onClick={() => setStep("review")}>
                  {t("queue.review")}
                </Button>
              </div>
            ) : null}
            {DEBUG_AVAILABLE ? (
              <button
                type="button"
                onClick={() => setShowDebug((v) => !v)}
                className="pointer-events-auto absolute right-3 top-16 z-20 flex size-9 items-center justify-center rounded-full bg-black/50 text-white"
                aria-label="Toggle scanner debug panel"
                style={{ top: "calc(3.5rem + env(safe-area-inset-top))" }}
              >
                <Bug className="size-4" />
              </button>
            ) : null}
            {DEBUG_AVAILABLE && showDebug ? <DebugPanel entry={scanner.debugEntry} onClose={() => setShowDebug(false)} /> : null}
          </>
        ) : null}
      </div>

      {step === "review" ? (
        <div className="absolute inset-0 z-20 flex flex-col bg-background text-foreground">
          <ScannerToolbar onClose={handleClose} title={t("queue.title")} />
          {correctingItem ? (
            <QueueItemCorrection
              item={correctingItem}
              onBack={returnToScanningAfterCorrection}
              onSelect={handleSelectCorrection}
              onSearchManually={scanner.searchManually}
              onSearchByCode={scanner.searchByCode}
            />
          ) : (
            <>
              <div className="flex-1 overflow-y-auto">
                <ScanQueue
                  queue={scanner.queue}
                  onRemove={scanner.removeItem}
                  onQuantityChange={scanner.updateQuantity}
                  onCorrect={setCorrectingId}
                />
              </div>
              <div className="flex gap-3 border-t p-4">
                <Button variant="outline" className="flex-1" onClick={() => setStep("scanning")}>
                  {t("queue.continueScanning")}
                </Button>
                <Button
                  className="flex-1"
                  disabled={isSubmitting || scanner.totalRecognizedQuantity === 0}
                  onClick={handleAddAll}
                >
                  {t("queue.addAll", { count: scanner.totalRecognizedQuantity })}
                </Button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {step === "done" ? (
        <div className="absolute inset-0 z-20 flex flex-col bg-background text-foreground">
          <ScannerToolbar onClose={handleClose} title={t("steps.close")} />
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <CheckCircle2 className="size-14 text-success" />
            <p className="text-lg font-semibold">{t("addedTitle")}</p>
            <p className="text-sm text-muted-foreground">{t("queue.addedCount", { count: addedCount })}</p>
            <div className="flex w-full max-w-xs flex-col gap-2">
              {/* Camera was never stopped — just switch views, no getUserMedia re-request. */}
              <Button size="lg" onClick={() => setStep("scanning")}>
                {t("scanAnother")}
              </Button>
              <Button size="lg" variant="outline" onClick={() => router.push("/collection")}>
                {t("goToCollection")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
