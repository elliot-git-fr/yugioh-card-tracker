export type OcrVariant = "enhanced" | "binarized" | "inverted";

function getContext2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d canvas context unavailable");
  return ctx;
}

function upscale(source: HTMLCanvasElement, factor: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * factor));
  canvas.height = Math.max(1, Math.round(source.height * factor));
  const ctx = getContext2d(canvas);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function toGrayscale(data: Uint8ClampedArray) {
  for (let i = 0; i < data.length; i += 4) {
    const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    data[i] = data[i + 1] = data[i + 2] = y;
  }
}

function stretchContrast(data: Uint8ClampedArray) {
  let min = 255;
  let max = 0;
  for (let i = 0; i < data.length; i += 4) {
    const v = data[i];
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const range = max - min || 1;
  for (let i = 0; i < data.length; i += 4) {
    const v = ((data[i] - min) * 255) / range;
    data[i] = data[i + 1] = data[i + 2] = v;
  }
}

/** 3x3 median filter — removes salt-and-pepper noise without blurring text edges as much as a mean blur would. */
function medianDenoise3x3(data: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length);
  const window: number[] = new Array(9);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = Math.min(height - 1, Math.max(0, y + dy));
          const nx = Math.min(width - 1, Math.max(0, x + dx));
          window[n++] = data[(ny * width + nx) * 4];
        }
      }
      window.sort((a, b) => a - b);
      const idx = (y * width + x) * 4;
      out[idx] = out[idx + 1] = out[idx + 2] = window[4];
      out[idx + 3] = 255;
    }
  }
  return out;
}

/** Unsharp mask: subtract a 3x3 box blur from the original to punch up edges (character strokes). */
function unsharpMask(data: Uint8ClampedArray, width: number, height: number, amount = 0.6): Uint8ClampedArray {
  const blurred = new Float64Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny < 0 || ny >= height || nx < 0 || nx >= width) continue;
          sum += data[(ny * width + nx) * 4];
          count++;
        }
      }
      blurred[y * width + x] = sum / count;
    }
  }
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const sharpened = data[idx] + amount * (data[idx] - blurred[y * width + x]);
      out[idx] = out[idx + 1] = out[idx + 2] = sharpened;
      out[idx + 3] = 255;
    }
  }
  return out;
}

/** Local-mean adaptive threshold via an integral image, so cost stays O(pixels) regardless of block size — needed since card lighting is rarely uniform edge-to-edge. */
function adaptiveThreshold(data: Uint8ClampedArray, width: number, height: number, blockSize = 15, c = 8): Uint8ClampedArray {
  const half = Math.floor(blockSize / 2);
  const stride = width + 1;
  const integral = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    for (let x = 0; x < width; x++) {
      rowSum += data[(y * width + x) * 4];
      integral[(y + 1) * stride + (x + 1)] = integral[y * stride + (x + 1)] + rowSum;
    }
  }
  const sumRegion = (x0: number, y0: number, x1: number, y1: number) =>
    integral[(y1 + 1) * stride + (x1 + 1)] -
    integral[y0 * stride + (x1 + 1)] -
    integral[(y1 + 1) * stride + x0] +
    integral[y0 * stride + x0];

  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - half);
    const y1 = Math.min(height - 1, y + half);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - half);
      const x1 = Math.min(width - 1, x + half);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const mean = sumRegion(x0, y0, x1, y1) / area;
      const idx = (y * width + x) * 4;
      const v = data[idx] > mean - c ? 255 : 0;
      out[idx] = out[idx + 1] = out[idx + 2] = v;
      out[idx + 3] = 255;
    }
  }
  return out;
}

/**
 * Produces an OCR-ready variant of a small cropped region: upscale so glyph
 * strokes are several pixels wide, grayscale, contrast-stretch, denoise,
 * sharpen, and (for "binarized"/"inverted") adaptive-threshold to pure
 * black/white — "inverted" additionally flips black/white for light text on
 * a dark card background, which the adaptive threshold alone gets backwards.
 * Tesseract is run against multiple variants and the highest-confidence
 * result wins — no single preprocessing recipe reads every card reliably
 * under real photo lighting.
 */
export function preprocessForOcr(source: HTMLCanvasElement, variant: OcrVariant): HTMLCanvasElement {
  const upscaled = upscale(source, 3);
  const ctx = getContext2d(upscaled);
  const imageData = ctx.getImageData(0, 0, upscaled.width, upscaled.height);

  toGrayscale(imageData.data);
  stretchContrast(imageData.data);
  let data = medianDenoise3x3(imageData.data, upscaled.width, upscaled.height);
  data = unsharpMask(data, upscaled.width, upscaled.height);
  if (variant === "binarized" || variant === "inverted") {
    data = adaptiveThreshold(data, upscaled.width, upscaled.height);
  }
  if (variant === "inverted") {
    for (let i = 0; i < data.length; i += 4) {
      const v = 255 - data[i];
      data[i] = data[i + 1] = data[i + 2] = v;
    }
  }

  const out = document.createElement("canvas");
  out.width = upscaled.width;
  out.height = upscaled.height;
  const finalData = new Uint8ClampedArray(data);
  getContext2d(out).putImageData(new ImageData(finalData, upscaled.width, upscaled.height), 0, 0);
  return out;
}
