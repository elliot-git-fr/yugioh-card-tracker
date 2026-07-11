"use client";

import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ScannerStep } from "@/hooks/use-scanner";

function stageForStep(step: ScannerStep): number {
  switch (step) {
    case "camera":
    case "preview":
      return 0;
    case "analyzing":
      return 1;
    case "searching":
    case "results":
      return 2;
    case "confirm":
      return 3;
    case "done":
      return 4;
  }
}

export function ScannerToolbar({ step, onClose }: { step: ScannerStep; onClose: () => void }) {
  const t = useTranslations("scanner.steps");
  const stage = stageForStep(step);
  const labels = [t("camera"), t("analyze"), t("search"), t("confirm"), t("add")];

  return (
    <div className="flex items-center gap-3 border-b bg-background px-3 py-2.5">
      <Button variant="ghost" size="icon" onClick={onClose} aria-label={t("close")}>
        <X className="size-5" />
      </Button>
      <ol className="flex flex-1 items-center justify-center gap-1.5">
        {labels.map((label, i) => (
          <li key={label} className="flex items-center gap-1.5">
            <span
              className={cn("size-1.5 rounded-full", i === stage ? "bg-primary" : i < stage ? "bg-primary/40" : "bg-muted")}
            />
            <span
              className={cn(
                "hidden text-xs sm:inline",
                i === stage ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>
      <div className="size-9 shrink-0" aria-hidden="true" />
    </div>
  );
}
