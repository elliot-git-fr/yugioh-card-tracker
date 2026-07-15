import { describe, expect, it } from "vitest";
import {
  aspectRatioScore,
  centerProximityScore,
  centroid,
  coverageScore,
  distance,
  measuredAspectRatio,
  polygonArea,
  rectangularityScore,
} from "./geometry";
import type { OrderedCorners } from "./types";

const square = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
];

describe("distance", () => {
  it("computes euclidean distance", () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });
});

describe("polygonArea", () => {
  it("computes the area of a square via the shoelace formula", () => {
    expect(polygonArea(square)).toBe(100);
  });

  it("is unaffected by winding direction", () => {
    expect(polygonArea([...square].reverse())).toBe(100);
  });
});

describe("centroid", () => {
  it("computes the average of all points", () => {
    expect(centroid(square)).toEqual({ x: 5, y: 5 });
  });
});

describe("rectangularityScore", () => {
  it("scores a perfect rectangle at 1", () => {
    expect(rectangularityScore(square)).toBeCloseTo(1, 5);
  });

  it("scores a sheared quadrilateral (non-90° angles) below 1", () => {
    const sheared = [
      { x: 2, y: 0 },
      { x: 12, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(rectangularityScore(sheared)).toBeLessThan(1);
    expect(rectangularityScore(sheared)).toBeGreaterThan(0);
  });

  it("returns 0 for anything other than a 4-point polygon", () => {
    expect(rectangularityScore([...square, { x: 5, y: 5 }])).toBe(0);
  });
});

describe("measuredAspectRatio", () => {
  it("measures a card-shaped (59/86) rectangle correctly", () => {
    const card: OrderedCorners = [
      { x: 0, y: 0 },
      { x: 59, y: 0 },
      { x: 59, y: 86 },
      { x: 0, y: 86 },
    ];
    expect(measuredAspectRatio(card)).toBeCloseTo(59 / 86, 5);
  });

  it("averages both opposite side pairs under a slight skew", () => {
    const skewed: OrderedCorners = [
      { x: 0, y: 0 },
      { x: 58, y: 0 },
      { x: 60, y: 86 },
      { x: 0, y: 86 },
    ];
    const ratio = measuredAspectRatio(skewed);
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(0.7);
  });
});

describe("aspectRatioScore", () => {
  it("scores an exact card ratio at 1", () => {
    expect(aspectRatioScore(59 / 86)).toBeCloseTo(1, 5);
  });

  it("scores a square (very wrong ratio) much lower", () => {
    expect(aspectRatioScore(1)).toBeLessThan(0.6);
  });
});

describe("centerProximityScore", () => {
  it("scores a centered quad at 1", () => {
    expect(centerProximityScore(square, 10, 10)).toBeCloseTo(1, 5);
  });

  it("scores an off-center quad lower", () => {
    const cornerQuad = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ];
    expect(centerProximityScore(cornerQuad, 100, 100)).toBeLessThan(0.9);
  });
});

describe("coverageScore", () => {
  it("saturates at 1 once the quad covers most of the frame", () => {
    expect(coverageScore(90 * 100, 100, 100, 0.9)).toBeCloseTo(1, 5);
    expect(coverageScore(100 * 100, 100, 100, 0.9)).toBe(1);
  });

  it("scores a tiny quad low", () => {
    expect(coverageScore(5 * 5, 100, 100)).toBeLessThan(0.05);
  });
});
