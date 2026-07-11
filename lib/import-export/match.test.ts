import { describe, expect, it } from "vitest";
import { duplicateKey, pickPrint } from "./pure-match";
import type { PrintCandidate } from "./types";

const prints: PrintCandidate[] = [
  { id: "p1", setName: "Metal Raiders", setCode: "MRD-000", setRarity: "Common" },
  { id: "p2", setName: "Metal Raiders", setCode: "MRD-000", setRarity: "Ultra Rare" },
  { id: "p3", setName: "Legend of Blue Eyes", setCode: "LOB-001", setRarity: "Ultra Rare" },
];

describe("pickPrint", () => {
  it("auto-selects the only print when there is exactly one", () => {
    expect(pickPrint([prints[0]], {})).toEqual(prints[0]);
  });

  it("returns null (ambiguous) when there are several prints and no hints", () => {
    expect(pickPrint(prints, {})).toBeNull();
  });

  it("narrows down by set code", () => {
    const result = pickPrint(prints, { setCode: "LOB-001" });
    expect(result).toEqual(prints[2]);
  });

  it("narrows down by set name + rarity when set code alone isn't enough", () => {
    const result = pickPrint(prints, { setName: "Metal Raiders", rarity: "Ultra Rare" });
    expect(result).toEqual(prints[1]);
  });

  it("is case-insensitive on hints", () => {
    const result = pickPrint(prints, { setCode: "lob-001" });
    expect(result).toEqual(prints[2]);
  });

  it("returns null when hints still leave more than one candidate", () => {
    const result = pickPrint(prints, { setName: "Metal Raiders" });
    expect(result).toBeNull();
  });

  it("returns null for an empty print list", () => {
    expect(pickPrint([], {})).toBeNull();
  });
});

describe("duplicateKey", () => {
  it("builds a stable key from cardId + cardPrintId + language + condition", () => {
    const key = duplicateKey({ cardId: "c1", cardPrintId: "p1", language: "fr", condition: "near_mint" });
    expect(key).toBe("c1::p1::fr::near_mint");
  });

  it("treats a null cardPrintId distinctly from any real id", () => {
    const withPrint = duplicateKey({ cardId: "c1", cardPrintId: "p1", language: "fr", condition: "near_mint" });
    const withoutPrint = duplicateKey({ cardId: "c1", cardPrintId: null, language: "fr", condition: "near_mint" });
    expect(withPrint).not.toBe(withoutPrint);
  });

  it("produces different keys when only language or condition differs", () => {
    const base = { cardId: "c1", cardPrintId: "p1" as string | null };
    expect(duplicateKey({ ...base, language: "fr", condition: "near_mint" })).not.toBe(
      duplicateKey({ ...base, language: "en", condition: "near_mint" }),
    );
    expect(duplicateKey({ ...base, language: "fr", condition: "near_mint" })).not.toBe(
      duplicateKey({ ...base, language: "fr", condition: "played" }),
    );
  });

  it("never matches on card name alone — same name, different cardId, differs", () => {
    const a = duplicateKey({ cardId: "card-a", cardPrintId: null, language: "fr", condition: "near_mint" });
    const b = duplicateKey({ cardId: "card-b", cardPrintId: null, language: "fr", condition: "near_mint" });
    expect(a).not.toBe(b);
  });
});
