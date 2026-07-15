export type GrayscaleImage = { pixels: ArrayLike<number>; width: number; height: number };

/**
 * Average hash (aHash): downsamples to `size`x`size` (8x8 by default,
 * giving a 64-bit hash) and sets each bit based on whether that cell is
 * above or below the overall mean brightness. Cheap, rotation/scale
 * sensitive but plenty robust for "is this visually the same crop as a
 * moment ago" — not meant to identify a card, only to catch an
 * accidental re-scan of the same physical card still sitting in frame.
 */
export function computeAverageHash(image: GrayscaleImage, size = 8): bigint {
  const { pixels, width, height } = image;
  const cellMeans = new Array<number>(size * size);

  for (let sy = 0; sy < size; sy++) {
    const y0 = Math.floor((sy / size) * height);
    const y1 = Math.max(y0 + 1, Math.floor(((sy + 1) / size) * height));
    for (let sx = 0; sx < size; sx++) {
      const x0 = Math.floor((sx / size) * width);
      const x1 = Math.max(x0 + 1, Math.floor(((sx + 1) / size) * width));

      let sum = 0;
      let count = 0;
      for (let y = y0; y < y1 && y < height; y++) {
        for (let x = x0; x < x1 && x < width; x++) {
          sum += pixels[y * width + x];
          count++;
        }
      }
      cellMeans[sy * size + sx] = count > 0 ? sum / count : 0;
    }
  }

  const mean = cellMeans.reduce((a, b) => a + b, 0) / cellMeans.length;

  const zero = BigInt(0);
  const one = BigInt(1);
  let hash = zero;
  for (const cell of cellMeans) {
    hash = (hash << one) | (cell >= mean ? one : zero);
  }
  return hash;
}

/** DOM-only convenience wrapper: downsamples a captured canvas straight to `size`x`size` (the browser does the box-filtering) and hashes it. */
export function hashCanvas(canvas: HTMLCanvasElement, size = 8): bigint {
  const small = document.createElement("canvas");
  small.width = size;
  small.height = size;
  const ctx = small.getContext("2d");
  if (!ctx) return BigInt(0);
  ctx.drawImage(canvas, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const gray = new Array<number>(size * size);
  for (let i = 0; i < gray.length; i++) {
    const o = i * 4;
    gray[i] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
  }
  return computeAverageHash({ pixels: gray, width: size, height: size }, size);
}

export function hammingDistance(a: bigint, b: bigint): number {
  const zero = BigInt(0);
  const one = BigInt(1);
  let x = a ^ b;
  let count = 0;
  while (x > zero) {
    count += Number(x & one);
    x >>= one;
  }
  return count;
}
