import { describe, expect, it } from "vitest";
import {
  computeBrightness,
  computeCenterBackgroundContrast,
  computeFrameDifference,
  computeSharpness,
  type PixelBuffer,
} from "./frame-metrics";

function solidFrame(width: number, height: number, gray: number): PixelBuffer {
  const data = new Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
    data[i + 3] = 255;
  }
  return { data, width, height };
}

function checkerboardFrame(width: number, height: number): PixelBuffer {
  const data = new Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // 2px blocks, not single-pixel alternation: a period-2 pattern sampled
      // at a stride-2 gradient (x-1 vs x+1) cancels out exactly, which would
      // under-represent real photographed edges that aren't pixel-perfect.
      const gray = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0 ? 0 : 255;
      data[i] = data[i + 1] = data[i + 2] = gray;
      data[i + 3] = 255;
    }
  }
  return { data, width, height };
}

describe("computeBrightness", () => {
  it("returns 0 for a solid black frame and ~255 for a solid white frame", () => {
    expect(computeBrightness(solidFrame(8, 8, 0))).toBe(0);
    expect(computeBrightness(solidFrame(8, 8, 255))).toBeCloseTo(255, 0);
  });

  it("returns the mid-gray value for a mid-gray frame", () => {
    expect(computeBrightness(solidFrame(8, 8, 128))).toBeCloseTo(128, 0);
  });
});

describe("computeSharpness", () => {
  it("is zero for a perfectly flat frame", () => {
    expect(computeSharpness(solidFrame(10, 10, 100))).toBe(0);
  });

  it("is high for a high-frequency checkerboard pattern", () => {
    const flat = computeSharpness(solidFrame(10, 10, 100));
    const sharp = computeSharpness(checkerboardFrame(10, 10));
    expect(sharp).toBeGreaterThan(flat);
    expect(sharp).toBeGreaterThan(50);
  });
});

describe("computeFrameDifference", () => {
  it("is zero between two identical frames", () => {
    const frame = checkerboardFrame(8, 8);
    expect(computeFrameDifference(frame, frame)).toBe(0);
  });

  it("is large between a black frame and a white frame", () => {
    const diff = computeFrameDifference(solidFrame(8, 8, 0), solidFrame(8, 8, 255));
    expect(diff).toBeCloseTo(255, 0);
  });

  it("is small between two nearly-identical frames (sensor noise)", () => {
    const a = solidFrame(8, 8, 120);
    const b = solidFrame(8, 8, 123);
    expect(computeFrameDifference(a, b)).toBeLessThan(5);
  });
});

describe("computeCenterBackgroundContrast", () => {
  it("is zero when center and background are the same", () => {
    expect(computeCenterBackgroundContrast(solidFrame(12, 12, 100))).toBe(0);
  });

  it("is high when the center differs sharply from the border (a card placed in an empty frame)", () => {
    const width = 12;
    const height = 12;
    const data = new Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const inCenter = x >= 3 && x < 9 && y >= 3 && y < 9;
        const gray = inCenter ? 220 : 20;
        data[i] = data[i + 1] = data[i + 2] = gray;
        data[i + 3] = 255;
      }
    }
    const contrast = computeCenterBackgroundContrast({ data, width, height });
    expect(contrast).toBeCloseTo(200, 0);
  });
});
