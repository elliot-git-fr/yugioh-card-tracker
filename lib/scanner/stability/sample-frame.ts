import { computeVisibleRegionCrop } from "@/lib/scanner/crop/crop-visible-region";
import type { PixelBuffer } from "./frame-metrics";

/**
 * Draws a small (default 48px-wide) downsample of exactly what's visible
 * under the framing box directly from the live video — one drawImage call,
 * no intermediate full-resolution canvas — cheap enough to run every
 * 250-400ms without competing with the actual capture/OCR work.
 */
export function sampleFrame(
  video: HTMLVideoElement,
  frameRect: { left: number; top: number; width: number; height: number },
  targetWidth = 48,
): PixelBuffer | null {
  if (video.videoWidth === 0 || video.videoHeight === 0) return null;

  const videoRect = video.getBoundingClientRect();
  const region = {
    left: frameRect.left - videoRect.left,
    top: frameRect.top - videoRect.top,
    width: frameRect.width,
    height: frameRect.height,
  };
  const crop = computeVisibleRegionCrop({
    videoWidth: video.videoWidth,
    videoHeight: video.videoHeight,
    containerWidth: videoRect.width,
    containerHeight: videoRect.height,
    region,
  });
  if (crop.sWidth <= 0 || crop.sHeight <= 0) return null;

  const targetHeight = Math.max(1, Math.round((crop.sHeight / crop.sWidth) * targetWidth));
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(video, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, targetWidth, targetHeight);
  const { data } = ctx.getImageData(0, 0, targetWidth, targetHeight);
  return { data, width: targetWidth, height: targetHeight };
}
