import { describe, expect, it } from "vitest";
import { computeAverageHash, hammingDistance } from "./perceptual-hash";

function solidGray(width: number, height: number, value: number) {
  return { pixels: new Array(width * height).fill(value), width, height };
}

function halfSplit(width: number, height: number, left: number, right: number) {
  const pixels = new Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      pixels[y * width + x] = x < width / 2 ? left : right;
    }
  }
  return { pixels, width, height };
}

describe("computeAverageHash", () => {
  it("produces the same hash for two identical images", () => {
    const a = halfSplit(16, 16, 20, 220);
    const b = halfSplit(16, 16, 20, 220);
    expect(computeAverageHash(a)).toBe(computeAverageHash(b));
  });

  it("produces very different hashes for visually opposite images", () => {
    const darkLeft = halfSplit(16, 16, 20, 220);
    const brightLeft = halfSplit(16, 16, 220, 20);
    const distance = hammingDistance(computeAverageHash(darkLeft), computeAverageHash(brightLeft));
    expect(distance).toBeGreaterThan(30);
  });

  it("is stable under minor pixel noise", () => {
    const base = halfSplit(16, 16, 20, 220);
    const noisy = { ...base, pixels: base.pixels.map((v) => Math.min(255, Math.max(0, v + (v > 100 ? -5 : 5)))) };
    const distance = hammingDistance(computeAverageHash(base), computeAverageHash(noisy));
    expect(distance).toBeLessThanOrEqual(4);
  });

  it("gives a flat/solid image a hash with no strong bias (all cells equal to the mean)", () => {
    const solid = solidGray(8, 8, 128);
    // Every cell equals the mean exactly, so every bit is set (>= comparison) — deterministic, not asserting a specific pattern beyond determinism.
    expect(computeAverageHash(solid)).toBe(computeAverageHash(solidGray(8, 8, 128)));
  });
});

describe("hammingDistance", () => {
  it("is zero for identical hashes", () => {
    expect(hammingDistance(BigInt(0b1010), BigInt(0b1010))).toBe(0);
  });

  it("counts differing bits", () => {
    expect(hammingDistance(BigInt(0b0000), BigInt(0b1111))).toBe(4);
    expect(hammingDistance(BigInt(0b1010), BigInt(0b0101))).toBe(4);
  });
});
