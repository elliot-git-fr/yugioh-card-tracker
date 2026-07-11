"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ImagePreview({
  imageUrl,
  onRetake,
  onContinue,
  isBusy,
}: {
  imageUrl: string;
  onRetake: () => void;
  onContinue: () => void;
  isBusy?: boolean;
}) {
  const t = useTranslations("scanner");

  return (
    <div className="flex flex-1 flex-col bg-black">
      {/* Locally captured blob preview — next/image doesn't optimize blob: URLs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl} alt="" className="min-h-0 flex-1 object-contain" />
      <div className="flex gap-3 p-4">
        <Button variant="outline" size="lg" className="flex-1" onClick={onRetake} disabled={isBusy}>
          <RotateCcw className="size-5" />
          {t("retake")}
        </Button>
        <Button size="lg" className="flex-1" onClick={onContinue} disabled={isBusy}>
          {t("continue")}
          <ArrowRight className="size-5" />
        </Button>
      </div>
    </div>
  );
}
