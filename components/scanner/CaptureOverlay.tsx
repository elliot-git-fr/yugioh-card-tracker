"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import { Camera, RefreshCw, Zap, ZapOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ScannerPhase } from "@/lib/scanner/stability/scan-gate";

const FRAME_COLOR_BY_PHASE: Record<ScannerPhase, string> = {
  idle: "border-white/90",
  "camera-ready": "border-white/90",
  "detecting-stability": "border-amber-400",
  capturing: "border-primary",
  analyzing: "border-primary",
  matched: "border-success",
  queued: "border-success",
  error: "border-destructive",
};

export function CaptureOverlay({
  frameRef,
  phase,
  statusText,
  queueCount,
  autoScanEnabled,
  onToggleAutoScan,
  onManualCapture,
  onFlipCamera,
  captureDisabled,
}: {
  frameRef: RefObject<HTMLDivElement | null>;
  phase: ScannerPhase;
  statusText: string;
  queueCount: number;
  autoScanEnabled: boolean;
  onToggleAutoScan: () => void;
  onManualCapture: () => void;
  onFlipCamera: () => void;
  captureDisabled?: boolean;
}) {
  const t = useTranslations("scanner");

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Centered independently of the bottom controls so it stays in the true
          viewport center on every screen size/orientation, not just between
          whatever padding the controls happen to need. */}
      <div className="pointer-events-none absolute inset-0 grid place-items-center px-6">
        <div className="flex flex-col items-center gap-3">
          <div
            ref={frameRef}
            className={cn(
              "aspect-[59/86] w-[72vw] max-w-[330px] rounded-2xl border-2 transition-colors",
              FRAME_COLOR_BY_PHASE[phase],
            )}
          />
          <p className="rounded-full bg-black/50 px-3 py-1 text-xs text-white">{statusText}</p>
        </div>
      </div>

      {queueCount > 0 ? (
        <div
          className="pointer-events-none absolute inset-x-0 flex justify-center"
          style={{ top: "calc(3.5rem + env(safe-area-inset-top))" }}
        >
          <Badge variant="success">{t("queue.counter", { count: queueCount })}</Badge>
        </div>
      ) : null}

      <div
        className="pointer-events-auto absolute inset-x-0 bottom-0 flex items-center justify-center gap-8"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <Button
          variant="secondary"
          size="icon"
          className="size-12 rounded-full"
          onClick={onFlipCamera}
          aria-label={t("flipCamera")}
        >
          <RefreshCw className="size-5" />
        </Button>
        <button
          type="button"
          onClick={onManualCapture}
          disabled={captureDisabled}
          aria-label={t("capture")}
          className="flex size-16 items-center justify-center rounded-full border-4 border-white bg-white/20 backdrop-blur transition-transform active:scale-95 disabled:opacity-50"
        >
          <Camera className="size-6 text-white" />
        </button>
        <Button
          variant="secondary"
          size="icon"
          className={cn("size-12 rounded-full", autoScanEnabled && "bg-primary text-primary-foreground hover:bg-primary/90")}
          onClick={onToggleAutoScan}
          aria-label={t(autoScanEnabled ? "autoScanOn" : "autoScanOff")}
          aria-pressed={autoScanEnabled}
        >
          {autoScanEnabled ? <Zap className="size-5" /> : <ZapOff className="size-5" />}
        </Button>
      </div>
    </div>
  );
}
