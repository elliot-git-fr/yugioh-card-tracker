import { describe, expect, it } from "vitest";
import { normalizeCardName } from "./normalize";

describe("normalizeCardName", () => {
  it("trims and lowercases", () => {
    expect(normalizeCardName("  Dark Magician  ")).toBe("dark magician");
  });

  it("strips accents", () => {
    expect(normalizeCardName("魔法使い")).toBe("");
    expect(normalizeCardName("Éclair Négatif")).toBe("eclair negatif");
    expect(normalizeCardName("Métamorphose")).toBe("metamorphose");
  });

  it("normalizes typographic apostrophes and quotes", () => {
    expect(normalizeCardName("Kuriboh’s")).toBe("kuriboh's");
    expect(normalizeCardName("“Test”")).toBe("test");
  });

  it("normalizes dash variants and collapses spaces around hyphens", () => {
    expect(normalizeCardName("Number 39 – Utopia")).toBe("number 39-utopia");
    expect(normalizeCardName("Blue -  Eyes")).toBe("blue-eyes");
  });

  it("collapses multiple spaces to one", () => {
    expect(normalizeCardName("Dark    Magician   Girl")).toBe("dark magician girl");
  });

  it("removes stray OCR noise characters but keeps digits", () => {
    expect(normalizeCardName("Number 39: Utopia!!")).toBe("number 39 utopia");
  });

  it("folds a bare pipe between letters into 'l' but drops isolated pipes", () => {
    expect(normalizeCardName("B|ue-Eyes")).toBe("blue-eyes");
    expect(normalizeCardName("Dark | Magician")).toBe("dark magician");
  });

  it("does not blindly rewrite 0/O or 1/I across the whole name", () => {
    expect(normalizeCardName("Slot Machine")).toBe("slot machine");
    expect(normalizeCardName("D.D. Warrior")).toBe("d d warrior");
  });
});
