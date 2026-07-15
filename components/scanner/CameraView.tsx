"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, CameraOff, Loader2, VideoOff, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CameraErrorKind, CameraStatus } from "@/hooks/use-camera";

export function CameraView({
  videoRef,
  status,
  error,
  onRetry,
  children,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  error: CameraErrorKind | null;
  onRetry: () => void;
  children?: React.ReactNode;
}) {
  const t = useTranslations("scanner.errors");

  if (status === "error" && error) {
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
      "in-use": { icon: CameraOff, title: t("inUseTitle"), description: t("inUseDescription") },
      "insecure-context": {
        icon: WifiOff,
        title: t("insecureContextTitle"),
        description: t("insecureContextDescription"),
      },
      "stream-start-failed": {
        icon: AlertTriangle,
        title: t("streamStartFailedTitle"),
        description: t("streamStartFailedDescription"),
      },
      timeout: { icon: AlertTriangle, title: t("timeoutTitle"), description: t("timeoutDescription") },
      unknown: { icon: AlertTriangle, title: t("unknownTitle"), description: t("unknownDescription") },
    };
    const { icon: Icon, title, description } = messages[error];

    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-black p-6 text-center text-white">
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
    <div className="relative h-full w-full overflow-hidden bg-black">
      <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover" />
      {(status === "idle" || status === "requesting") && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
          <Loader2 className="size-8 animate-spin" />
          <p className="text-sm text-white/80">{t("opening")}</p>
        </div>
      )}
      {children}
    </div>
  );
}
