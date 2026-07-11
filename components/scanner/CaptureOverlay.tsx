"use client";

import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CaptureOverlay({
  onCapture,
  onFlipCamera,
  disabled,
}: {
  onCapture: () => void;
  onFlipCamera: () => void;
  disabled?: boolean;
}) {
  const t = useTranslations("scanner");

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
      <div className="flex justify-center pt-8">
        <div className="aspect-[59/86] w-56 max-w-[70vw] rounded-2xl border-2 border-dashed border-white/70" />
      </div>
      <div className="pointer-events-auto flex items-center justify-center gap-8 pb-10">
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
          onClick={onCapture}
          disabled={disabled}
          aria-label={t("capture")}
          className="flex size-16 items-center justify-center rounded-full border-4 border-white bg-white/20 backdrop-blur transition-transform active:scale-95 disabled:opacity-50"
        >
          <span className="size-12 rounded-full bg-white" />
        </button>
        <div className="size-12" aria-hidden="true" />
      </div>
    </div>
  );
}
