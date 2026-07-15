export type PixelBuffer = { data: ArrayLike<number>; width: number; height: number };

function lumaAt(data: ArrayLike<number>, index: number): number {
  return 0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2];
}

/** Mean luma (0..255) of a frame — used to reject too-dark/too-bright captures. */
export function computeBrightness(frame: PixelBuffer): number {
  const { data } = frame;
  const pixelCount = data.length / 4;
  if (pixelCount === 0) return 0;
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += lumaAt(data, i);
  return sum / pixelCount;
}

/** Mean absolute luma gradient (a cheap Sobel-lite edge-density proxy) — low for a blurry/out-of-focus frame, higher once card text/artwork is in focus. */
export function computeSharpness(frame: PixelBuffer): number {
  const { data, width, height } = frame;
  if (width < 3 || height < 3) return 0;
  let sum = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;
      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;
      const gx = lumaAt(data, right) - lumaAt(data, left);
      const gy = lumaAt(data, down) - lumaAt(data, up);
      sum += Math.abs(gx) + Math.abs(gy);
      count++;
    }
  }
  return count > 0 ? sum / count : 0;
}

/** Mean absolute luma difference between two same-sized frames — a motion/instability signal between consecutive preview samples. */
export function computeFrameDifference(previous: PixelBuffer, current: PixelBuffer): number {
  const a = previous.data;
  const b = current.data;
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < n; i += 4) {
    sum += Math.abs(lumaAt(a, i) - lumaAt(b, i));
    count++;
  }
  return count > 0 ? sum / count : 0;
}

/**
 * Absolute luma difference between the frame's inner region and its border
 * ring. The framing box already tells us exactly where a card should be, so
 * rather than searching for a shape, we just check whether the center looks
 * different from the background around it — near zero when the frame is
 * empty, higher once a card (with its own colors/art) fills it.
 */
export function computeCenterBackgroundContrast(frame: PixelBuffer): number {
  const { data, width, height } = frame;
  if (width < 4 || height < 4) return 0;

  const cx0 = Math.floor(width * 0.25);
  const cx1 = Math.ceil(width * 0.75);
  const cy0 = Math.floor(height * 0.25);
  const cy1 = Math.ceil(height * 0.75);

  let centerSum = 0;
  let centerCount = 0;
  let borderSum = 0;
  let borderCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const l = lumaAt(data, i);
      const inCenter = x >= cx0 && x < cx1 && y >= cy0 && y < cy1;
      if (inCenter) {
        centerSum += l;
        centerCount++;
      } else {
        borderSum += l;
        borderCount++;
      }
    }
  }

  const centerMean = centerCount > 0 ? centerSum / centerCount : 0;
  const borderMean = borderCount > 0 ? borderSum / borderCount : 0;
  return Math.abs(centerMean - borderMean);
}
