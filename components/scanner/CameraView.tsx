"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, CameraOff, VideoOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CameraErrorKind } from "@/hooks/use-camera";

export function CameraView({
  videoRef,
  error,
  onRetry,
  children,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  error: CameraErrorKind | null;
  onRetry: () => void;
  children?: React.ReactNode;
}) {
  const t = useTranslations("scanner.errors");

  if (error) {
    const messages: Record<CameraErrorKind, { icon: typeof AlertTriangle; title: string; description: string }> = {
      "permission-denied": {
        icon: CameraOff,
        title: t("permissionDeniedTitle"),
        description: t("permissionDeniedDescription"),
      },
      "not-found": { icon: VideoOff, title: t("notFoundTitle"), description: t("notFoundDescription") },
      "not-supported": {
        icon: AlertTriangle,
        title: t("notSupportedTitle"),
        description: t("notSupportedDescription"),
      },
      unknown: { icon: AlertTriangle, title: t("unknownTitle"), description: t("unknownDescription") },
    };
    const { icon: Icon, title, description } = messages[error];

    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-black p-6 text-center text-white">
        <Icon className="size-10 text-white/70" />
        <div className="space-y-1">
          <p className="text-base font-medium">{title}</p>
          <p className="text-sm text-white/70">{description}</p>
        </div>
        <Button variant="secondary" onClick={onRetry}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  return (
    <div className="relative flex-1 overflow-hidden bg-black">
      <video ref={videoRef} autoPlay playsInline muted className="size-full object-cover" />
      {children}
    </div>
  );
}
