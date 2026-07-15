import { describe, expect, it } from "vitest";
import { shouldEarlyExit } from "./early-exit";

describe("shouldEarlyExit", () => {
  it("never exits early when the policy is null (set-code field: always test every zone/variant)", () => {
    expect(shouldEarlyExit(null, 5, 100, "LOB-EN001")).toBe(false);
  });

  const policy = { minConfidence: 90, minZonesTested: 2, isValid: (text: string) => text.length > 0 };

  it("refuses to exit before minZonesTested zones have been fully tried, even with high confidence and valid text", () => {
    expect(shouldEarlyExit(policy, 0, 99, "Dark Magician")).toBe(false);
    expect(shouldEarlyExit(policy, 1, 99, "Dark Magician")).toBe(false);
  });

  it("refuses to exit when confidence is below the threshold, even once enough zones were tried", () => {
    expect(shouldEarlyExit(policy, 2, 89, "Dark Magician")).toBe(false);
  });

  it("refuses to exit when the text fails business validation, even with high confidence", () => {
    const strictPolicy = { ...policy, isValid: () => false };
    expect(shouldEarlyExit(strictPolicy, 2, 99, "garbage")).toBe(false);
  });

  it("allows an early exit once enough zones were tried, confidence is high, and the text is valid", () => {
    expect(shouldEarlyExit(policy, 2, 95, "Dark Magician")).toBe(true);
  });

  it("allows an early exit on a later zone too, not only exactly at minZonesTested", () => {
    expect(shouldEarlyExit(policy, 3, 95, "Dark Magician")).toBe(true);
  });
});
