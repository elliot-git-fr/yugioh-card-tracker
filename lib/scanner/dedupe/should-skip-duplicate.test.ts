import { describe, expect, it } from "vitest";
import { isDuplicateScan } from "./should-skip-duplicate";

describe("isDuplicateScan", () => {
  it("is never a duplicate when there is no previous scan", () => {
    expect(isDuplicateScan(null, { hash: BigInt(0), normalizedName: "dark magician", timestamp: 1000 })).toBe(false);
  });

  it("flags a duplicate when name and hash both match within the window", () => {
    const previous = { hash: BigInt(0b10101010), normalizedName: "dark magician", timestamp: 1000 };
    const current = { hash: BigInt(0b10101010), normalizedName: "dark magician", timestamp: 1500 };
    expect(isDuplicateScan(previous, current)).toBe(true);
  });

  it("does not flag a duplicate once the time window has elapsed", () => {
    const previous = { hash: BigInt(0b10101010), normalizedName: "dark magician", timestamp: 1000 };
    const current = { hash: BigInt(0b10101010), normalizedName: "dark magician", timestamp: 10000 };
    expect(isDuplicateScan(previous, current)).toBe(false);
  });

  it("does not flag a duplicate when the recognized name differs, even if visually similar", () => {
    const previous = { hash: BigInt(0b10101010), normalizedName: "dark magician", timestamp: 1000 };
    const current = { hash: BigInt(0b10101010), normalizedName: "dark magician girl", timestamp: 1200 };
    expect(isDuplicateScan(previous, current)).toBe(false);
  });

  it("does not flag a duplicate when the hash differs too much, even with the same name", () => {
    const previous = { hash: BigInt("0x0000000000000000"), normalizedName: "dark magician", timestamp: 1000 };
    const current = { hash: BigInt("0xffffffffffffffff"), normalizedName: "dark magician", timestamp: 1200 };
    expect(isDuplicateScan(previous, current)).toBe(false);
  });

  it("does not flag a duplicate when both names are empty (nothing recognized)", () => {
    const previous = { hash: BigInt(0b10101010), normalizedName: "", timestamp: 1000 };
    const current = { hash: BigInt(0b10101010), normalizedName: "", timestamp: 1200 };
    expect(isDuplicateScan(previous, current)).toBe(false);
  });
});
