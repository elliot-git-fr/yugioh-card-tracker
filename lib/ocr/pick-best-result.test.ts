import { describe, expect, it } from "vitest";
import { pickBestOcrResult } from "./pick-best-result";

describe("pickBestOcrResult", () => {
  it("returns null for an empty list", () => {
    expect(pickBestOcrResult([])).toBeNull();
  });

  it("returns the single entry when there's only one", () => {
    const only = { confidence: 42, text: "a" };
    expect(pickBestOcrResult([only])).toBe(only);
  });

  it("picks the highest-confidence entry regardless of order", () => {
    const low = { confidence: 20, text: "low" };
    const high = { confidence: 90, text: "high" };
    const mid = { confidence: 55, text: "mid" };
    expect(pickBestOcrResult([low, high, mid])).toBe(high);
    expect(pickBestOcrResult([high, low, mid])).toBe(high);
  });

  it("keeps the first entry when confidences tie", () => {
    const a = { confidence: 70, text: "a" };
    const b = { confidence: 70, text: "b" };
    expect(pickBestOcrResult([a, b])).toBe(a);
  });
});
