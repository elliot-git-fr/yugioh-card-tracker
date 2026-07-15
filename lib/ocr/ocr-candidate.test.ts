import { describe, expect, it } from "vitest";
import { isPlausibleNameCandidate, selectTopCandidates, type OcrCandidate } from "./ocr-candidate";

describe("isPlausibleNameCandidate", () => {
  it("accepts a plausible card name", () => {
    expect(isPlausibleNameCandidate("dark magician")).toBe(true);
    expect(isPlausibleNameCandidate("blue-eyes white dragon")).toBe(true);
    expect(isPlausibleNameCandidate("kuriboh's")).toBe(true);
  });

  it("rejects text that's too short or too long", () => {
    expect(isPlausibleNameCandidate("a")).toBe(false);
    expect(isPlausibleNameCandidate("x".repeat(61))).toBe(false);
  });

  it("rejects digits/punctuation-only text", () => {
    expect(isPlausibleNameCandidate("12345")).toBe(false);
    expect(isPlausibleNameCandidate("- - -")).toBe(false);
  });

  it("rejects copyright/legal text", () => {
    expect(isPlausibleNameCandidate("2020 konami")).toBe(false);
    expect(isPlausibleNameCandidate("all rights reserved")).toBe(false);
  });

  it("rejects a run of 5+ repeated characters", () => {
    expect(isPlausibleNameCandidate("iiiiiiii")).toBe(false);
  });

  it("rejects text with too low a letter ratio", () => {
    expect(isPlausibleNameCandidate("4#2$1%9@6")).toBe(false);
  });
});

describe("selectTopCandidates", () => {
  const isPlausible = () => true;

  it("sorts by confidence descending and caps at the limit", () => {
    const candidates: OcrCandidate[] = [
      { text: "a", normalizedText: "a", confidence: 40, region: "zone0", preprocessing: "enhanced" },
      { text: "b", normalizedText: "b", confidence: 90, region: "zone1", preprocessing: "enhanced" },
      { text: "c", normalizedText: "c", confidence: 60, region: "zone2", preprocessing: "binarized" },
    ];
    const top = selectTopCandidates(candidates, 2, isPlausible);
    expect(top.map((c) => c.text)).toEqual(["b", "c"]);
  });

  it("filters out implausible candidates even if they have high confidence", () => {
    const candidates: OcrCandidate[] = [
      { text: "©2020 konami", normalizedText: "2020 konami", confidence: 95, region: "zone0", preprocessing: "enhanced" },
      { text: "dark magician", normalizedText: "dark magician", confidence: 50, region: "zone1", preprocessing: "enhanced" },
    ];
    const top = selectTopCandidates(candidates, 3, (text) => !text.includes("konami"));
    expect(top).toHaveLength(1);
    expect(top[0].text).toBe("dark magician");
  });
});
