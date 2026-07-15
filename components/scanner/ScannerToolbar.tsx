"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ScannerToolbar({
  onClose,
  title,
  overlay,
}: {
  onClose: () => void;
  title?: ReactNode;
  /** Floats over the fullscreen camera video instead of taking normal-flow header space. */
  overlay?: boolean;
}) {
  const t = useTranslations("scanner.steps");

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-3 py-2.5",
        overlay
          ? "pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/60 to-transparent text-white"
          : "border-b bg-background",
      )}
      style={overlay ? { paddingTop: "calc(0.75rem + env(safe-area-inset-top))" } : undefined}
    >
      <Button
        variant="ghost"
        size="icon"
        onClick={onClose}
        aria-label={t("close")}
        className={cn("pointer-events-auto", overlay && "text-white hover:bg-white/10 hover:text-white")}
      >
        <X className="size-5" />
      </Button>
      <div className="flex-1 text-center text-sm font-medium">{title}</div>
      <div className="size-9 shrink-0" aria-hidden="true" />
    </div>
  );
}
