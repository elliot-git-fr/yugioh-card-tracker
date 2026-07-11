"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddCardForm } from "@/components/collection/add-card-form";
import { useAddCardMutation } from "@/hooks/use-collection";
import { useCamera } from "@/hooks/use-camera";
import { useScanner } from "@/hooks/use-scanner";
import { ScannerToolbar } from "./ScannerToolbar";
import { CameraView } from "./CameraView";
import { CaptureOverlay } from "./CaptureOverlay";
import { ImagePreview } from "./ImagePreview";
import { RecognitionCard } from "./RecognitionCard";

export function ScannerView({ defaultLanguage }: { defaultLanguage: string }) {
  const router = useRouter();
  const t = useTranslations("scanner");
  const camera = useCamera();
  const scanner = useScanner();
  const addCard = useAddCardMutation();
  const previewUrl = useMemo(
    () => (scanner.capturedImage ? URL.createObjectURL(scanner.capturedImage) : null),
    [scanner.capturedImage],
  );

  useEffect(() => {
    camera.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (scanner.error === "ocr") toast.error(t("errors.ocrFailed"));
    if (scanner.error === "search") toast.error(t("errors.searchFailed"));
  }, [scanner.error, t]);

  async function handleCaptureClick() {
    const blob = await camera.capture();
    if (!blob) return;
    camera.stop();
    scanner.handleCapture(blob);
  }

  function handleRetake() {
    scanner.retake();
    camera.start();
  }

  function handleClose() {
    camera.stop();
    router.back();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <ScannerToolbar step={scanner.step} onClose={handleClose} />

      {scanner.step === "camera" ? (
        <CameraView videoRef={camera.videoRef} error={camera.error} onRetry={() => camera.start(camera.facing)}>
          <CaptureOverlay
            onCapture={handleCaptureClick}
            onFlipCamera={() => camera.start(camera.facing === "environment" ? "user" : "environment")}
            disabled={!camera.isActive}
          />
        </CameraView>
      ) : null}

      {scanner.step === "preview" && previewUrl ? (
        <ImagePreview imageUrl={previewUrl} onRetake={handleRetake} onContinue={scanner.analyze} />
      ) : null}

      {scanner.step === "analyzing" || scanner.step === "searching" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-black text-white">
          <Loader2 className="size-8 animate-spin" />
          <p className="text-sm text-white/80">
            {scanner.step === "analyzing" ? t("analyzing") : t("searching")}
          </p>
        </div>
      ) : null}

      {scanner.step === "results" ? (
        <RecognitionCard
          detectedName={scanner.ocrResult?.name ?? ""}
          confidence={scanner.ocrResult?.confidence ?? 0}
          results={scanner.searchResults}
          onSelect={scanner.selectCard}
        />
      ) : null}

      {scanner.step === "confirm" && scanner.selectedCard ? (
        <div className="flex-1 overflow-y-auto p-4">
          <AddCardForm
            card={scanner.selectedCard}
            defaultLanguage={defaultLanguage}
            onBack={scanner.backToResults}
            pending={addCard.isPending}
            onSubmit={async (values) => {
              await addCard.mutateAsync(values);
              scanner.markDone();
            }}
          />
        </div>
      ) : null}

      {scanner.step === "done" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <CheckCircle2 className="size-14 text-success" />
          <p className="text-lg font-semibold">{t("addedTitle")}</p>
          <div className="flex w-full max-w-xs flex-col gap-2">
            <Button
              size="lg"
              onClick={() => {
                scanner.retake();
                camera.start();
              }}
            >
              {t("scanAnother")}
            </Button>
            <Button size="lg" variant="outline" onClick={() => router.push("/collection")}>
              {t("goToCollection")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
