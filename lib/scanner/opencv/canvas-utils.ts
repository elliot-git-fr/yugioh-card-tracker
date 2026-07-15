import { CARD_ASPECT_RATIO } from "./geometry";

function getContext2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d canvas context unavailable");
  return ctx;
}

/** Downscales `source` so its longest side is at most `maxDimension` — contour detection doesn't need full camera resolution and is much cheaper on a smaller image. Never upscales. */
export function resizeForAnalysis(source: HTMLCanvasElement, maxDimension: number): { canvas: HTMLCanvasElement; scale: number } {
  const scale = Math.min(1, maxDimension / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  getContext2d(canvas).drawImage(source, 0, 0, canvas.width, canvas.height);
  return { canvas, scale };
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/jpeg", quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("canvas.toBlob returned null"));
      },
      type,
      quality,
    );
  });
}

export async function blobToCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  getContext2d(canvas).drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

/**
 * Phase 6 fallback: when no reliable card quadrilateral was found, don't
 * block the scan — reuse the existing central crop as-is, just letterboxed/
 * cropped to the card's 59/86 ratio and resized to the same fixed
 * `targetWidth`x`targetHeight` a successful rectification would produce, so
 * the OCR zone percentages downstream stay meaningful either way.
 */
export function centralCropFallback(source: HTMLCanvasElement, targetWidth: number, targetHeight: number): HTMLCanvasElement {
  const sourceRatio = source.width / source.height;
  let sx = 0;
  let sy = 0;
  let sWidth = source.width;
  let sHeight = source.height;

  if (sourceRatio > CARD_ASPECT_RATIO) {
    // Source is wider than a card — crop the sides.
    sWidth = Math.round(source.height * CARD_ASPECT_RATIO);
    sx = Math.round((source.width - sWidth) / 2);
  } else if (sourceRatio < CARD_ASPECT_RATIO) {
    // Source is taller/narrower than a card — crop top/bottom.
    sHeight = Math.round(source.width / CARD_ASPECT_RATIO);
    sy = Math.round((source.height - sHeight) / 2);
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  getContext2d(canvas).drawImage(source, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);
  return canvas;
}
