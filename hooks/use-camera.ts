"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cropVisibleRegionToCanvas } from "@/lib/scanner/crop/crop-visible-region";

export type CameraFacing = "environment" | "user";
export type CameraStatus = "idle" | "requesting" | "ready" | "error";
export type CameraErrorKind =
  | "permission-denied"
  | "not-found"
  | "not-supported"
  | "in-use"
  | "insecure-context"
  | "stream-start-failed"
  | "timeout"
  | "unknown";

const READY_TIMEOUT_MS = 8000;

function classifyError(err: unknown): CameraErrorKind {
  if (err instanceof DOMException) {
    if (err.name === "NotAllowedError" || err.name === "SecurityError") return "permission-denied";
    if (err.name === "NotFoundError" || err.name === "OverconstrainedError") return "not-found";
    if (err.name === "NotReadableError" || err.name === "TrackStartError") return "in-use";
  }
  return "unknown";
}

function stopTracks(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

/**
 * Constraint tiers tried in order — never `exact`, which throws outright on
 * devices/browsers that don't have a matching camera instead of falling
 * back. Print-code text is small even on a well-framed card photo, so a
 * higher resolution matters a lot for OCR accuracy — try 1920x1080 first
 * (still just `ideal`, so a device that can't do it gets its closest match
 * rather than failing outright), then progressively relax to 1280x720, then
 * facingMode only, then any camera at all.
 */
export function buildConstraintTiers(facing: CameraFacing): MediaStreamConstraints[] {
  return [
    { video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
    { video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
    { video: { facingMode: facing }, audio: false },
    { video: true, audio: false },
  ];
}

/**
 * Thin wrapper around navigator.mediaDevices.getUserMedia — no camera
 * library. Owns the video element ref, the active stream, and error
 * classification (permission refused / no camera / unsupported browser /
 * insecure context / stream failed to actually start playing).
 *
 * `status` only reaches "ready" once the video element has real decoded
 * dimensions (videoWidth/videoHeight > 0) — a resolved getUserMedia promise
 * is not enough on its own, since play() can silently stall or reject on
 * mobile Safari/Chrome. An 8s watchdog forces "error" instead of leaving the
 * UI stuck on a black screen if that never happens.
 */
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const generationRef = useRef(0);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<CameraErrorKind | null>(null);
  const [facing, setFacing] = useState<CameraFacing>("environment");

  const stop = useCallback(() => {
    generationRef.current += 1;
    stopTracks(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("idle");
  }, []);

  const start = useCallback(
    async (preferredFacing: CameraFacing = "environment") => {
      const generation = ++generationRef.current;
      stopTracks(streamRef.current);
      streamRef.current = null;

      const secure = typeof window !== "undefined" ? window.isSecureContext : true;
      console.info("[camera] secure-context", {
        isSecureContext: secure,
        protocol: typeof location !== "undefined" ? location.protocol : "n/a",
        hostname: typeof location !== "undefined" ? location.hostname : "n/a",
      });

      if (!secure) {
        setError("insecure-context");
        setStatus("error");
        return;
      }

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setError("not-supported");
        setStatus("error");
        return;
      }

      setError(null);
      setStatus("requesting");
      console.info("[camera] requesting");

      let stream: MediaStream | null = null;
      let lastErr: unknown = null;
      let tierIndex = -1;
      const tiers = buildConstraintTiers(preferredFacing);
      for (let i = 0; i < tiers.length; i++) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(tiers[i]);
          tierIndex = i;
          break;
        } catch (err) {
          lastErr = err;
          stream = null;
        }
      }

      if (generation !== generationRef.current) {
        // A newer start()/stop() call superseded this one while we awaited.
        stopTracks(stream);
        return;
      }

      if (!stream) {
        console.error("[camera] error", lastErr);
        setError(classifyError(lastErr));
        setStatus("error");
        return;
      }

      console.info("[camera] stream-created", { tier: tierIndex });
      console.info("[camera] track-settings", stream.getVideoTracks()[0]?.getSettings() ?? {});
      streamRef.current = stream;
      setFacing(preferredFacing);

      const video = videoRef.current;
      if (!video) {
        stopTracks(stream);
        streamRef.current = null;
        setError("unknown");
        setStatus("error");
        return;
      }

      let timedOut = false;
      const timeoutId = setTimeout(() => {
        if (generation !== generationRef.current) return;
        timedOut = true;
        stopTracks(streamRef.current);
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setError("timeout");
        setStatus("error");
      }, READY_TIMEOUT_MS);

      try {
        video.srcObject = stream;

        await new Promise<void>((resolve) => {
          if (video.readyState >= 1) {
            resolve();
            return;
          }
          video.onloadedmetadata = () => resolve();
        });
        if (timedOut || generation !== generationRef.current) return;
        console.info("[camera] metadata-loaded");

        await video.play();
        if (timedOut || generation !== generationRef.current) return;
        console.info("[camera] video-playing");

        await new Promise<void>((resolve) => {
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            resolve();
            return;
          }
          const onDimensions = () => {
            if (video.videoWidth > 0 && video.videoHeight > 0) {
              video.removeEventListener("loadeddata", onDimensions);
              video.removeEventListener("resize", onDimensions);
              resolve();
            }
          };
          video.addEventListener("loadeddata", onDimensions);
          video.addEventListener("resize", onDimensions);
        });
        if (timedOut || generation !== generationRef.current) return;

        clearTimeout(timeoutId);
        console.info("[camera] ready", { width: video.videoWidth, height: video.videoHeight });
        setStatus("ready");
      } catch (err) {
        clearTimeout(timeoutId);
        if (timedOut || generation !== generationRef.current) return;
        console.error("[camera] error", err);
        stopTracks(streamRef.current);
        streamRef.current = null;
        video.srcObject = null;
        setError("stream-start-failed");
        setStatus("error");
      }
    },
    [],
  );

  /**
   * Captures the current frame to a canvas. When `frameRect` (a
   * getBoundingClientRect()-style rect in the same coordinate space as the
   * video element, e.g. the on-screen framing box) is given, crops to
   * exactly what's visible under it instead of the full frame — see
   * lib/scanner/crop/crop-visible-region.ts for the object-cover math.
   */
  const capture = useCallback((frameRect?: { left: number; top: number; width: number; height: number }): HTMLCanvasElement | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;

    if (frameRect) return cropVisibleRegionToCanvas(video, frameRect);

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  }, []);

  /**
   * Re-attaches the existing stream/video pairing without ever calling
   * getUserMedia again — the fix for the black-screen-after-a-scan bug,
   * which came from re-requesting or re-mounting instead of just resuming
   * playback on the same MediaStream. Safe to call anytime; it's a no-op
   * when the video is already correctly attached and playing.
   */
  const resumeVideo = useCallback(async () => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video || !stream) return;

    if (video.srcObject !== stream) video.srcObject = stream;
    if (video.paused || video.readyState < video.HAVE_CURRENT_DATA) {
      try {
        await video.play();
      } catch (err) {
        console.error("[camera] resume-failed", err);
      }
    }

    console.info("[camera] session", {
      streamActive: stream.active,
      videoPaused: video.paused,
      readyState: video.readyState,
      width: video.videoWidth,
      height: video.videoHeight,
    });
  }, []);

  // iOS/Safari can pause decoding on a backgrounded tab even though the
  // MediaStream itself stays alive — resume playback (never re-request the
  // stream) once the tab is visible again.
  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === "visible") void resumeVideo();
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [resumeVideo]);

  useEffect(() => stop, [stop]);

  return { videoRef, status, isActive: status === "ready", error, facing, start, stop, capture, resumeVideo };
}
