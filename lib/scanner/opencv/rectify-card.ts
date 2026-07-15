import { loadOpenCv } from "./load-opencv";
import { warpCardPerspective } from "./warp-perspective";
import { canvasToBlob, centralCropFallback } from "./canvas-utils";
import type { OrderedCorners, RectifiedCardResult } from "./types";

/** ~708x1032 keeps the 59/86 card ratio exactly and gives Tesseract a fixed, comfortably high resolution to read regardless of which path (rectified or fallback) produced the image. */
export const RECTIFIED_WIDTH = 708;
export const RECTIFIED_HEIGHT = Math.round(RECTIFIED_WIDTH * (86 / 59));

/**
 * Produces a normalized, upright, fixed-size card image from the raw
 * central-crop `sourceCanvas` and a detected quad (or null). Never throws
 * and never blocks the scan (Phase 6): a missing quad, or any OpenCV error
 * during warping, falls back to a plain central crop instead.
 */
export async function rectifyCard(sourceCanvas: HTMLCanvasElement, quad: OrderedCorners | null, quadScore: number | null): Promise<RectifiedCardResult> {
  if (!quad) {
    console.info("[scanner] fallback", { reason: "no-quad-detected" });
    return fallbackResult(sourceCanvas);
  }

  try {
    const cv = await loadOpenCv();
    const src = cv.imread(sourceCanvas);
    let dst;
    try {
      dst = warpCardPerspective(cv, src, quad, RECTIFIED_WIDTH, RECTIFIED_HEIGHT);
      const outCanvas = document.createElement("canvas");
      outCanvas.width = RECTIFIED_WIDTH;
      outCanvas.height = RECTIFIED_HEIGHT;
      cv.imshow(outCanvas, dst);
      const image = await canvasToBlob(outCanvas);
      console.info("[scanner] perspective", { width: RECTIFIED_WIDTH, height: RECTIFIED_HEIGHT, confidence: quadScore });
      return { image, corners: quad, confidence: quadScore ?? 0, usedFallback: false };
    } finally {
      src.delete();
      dst?.delete();
    }
  } catch (err) {
    console.error("[scanner] perspective-error", err);
    console.info("[scanner] fallback", { reason: "perspective-transform-failed" });
    return fallbackResult(sourceCanvas);
  }
}

async function fallbackResult(sourceCanvas: HTMLCanvasElement): Promise<RectifiedCardResult> {
  const canvas = centralCropFallback(sourceCanvas, RECTIFIED_WIDTH, RECTIFIED_HEIGHT);
  const image = await canvasToBlob(canvas);
  return { image, corners: [], confidence: 0, usedFallback: true };
}
