"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CameraFacing = "environment" | "user";
export type CameraErrorKind = "permission-denied" | "not-found" | "not-supported" | "unknown";

function classifyError(err: unknown): CameraErrorKind {
  if (err instanceof DOMException) {
    if (err.name === "NotAllowedError" || err.name === "SecurityError") return "permission-denied";
    if (err.name === "NotFoundError" || err.name === "OverconstrainedError") return "not-found";
  }
  return "unknown";
}

/**
 * Thin wrapper around navigator.mediaDevices.getUserMedia — no camera
 * library. Owns the video element ref, the active stream, and error
 * classification (permission refused / no camera / unsupported browser).
 * Rear camera is requested first; front camera is a silent fallback if the
 * rear one isn't available rather than surfacing an error immediately.
 */
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<CameraErrorKind | null>(null);
  const [facing, setFacing] = useState<CameraFacing>("environment");

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsActive(false);
  }, []);

  const attachStream = useCallback((stream: MediaStream, facingUsed: CameraFacing) => {
    streamRef.current = stream;
    setFacing(facingUsed);
    setIsActive(true);
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      void videoRef.current.play();
    }
  }, []);

  const start = useCallback(
    async (preferredFacing: CameraFacing = "environment") => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setError("not-supported");
        return;
      }
      setError(null);
      stop();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: preferredFacing } },
          audio: false,
        });
        attachStream(stream, preferredFacing);
      } catch (err) {
        if (preferredFacing === "environment") {
          // Rear camera unavailable (e.g. desktop webcam, some tablets) —
          // retry with whatever camera the device has before giving up.
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            attachStream(stream, "user");
            return;
          } catch (fallbackErr) {
            setError(classifyError(fallbackErr));
            return;
          }
        }
        setError(classifyError(err));
      }
    },
    [stop, attachStream],
  );

  const capture = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || video.readyState < video.HAVE_CURRENT_DATA) return null;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.92));
  }, []);

  useEffect(() => stop, [stop]);

  return { videoRef, isActive, error, facing, start, stop, capture };
}
