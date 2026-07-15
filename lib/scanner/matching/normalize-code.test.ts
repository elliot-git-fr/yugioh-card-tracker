import { describe, expect, it } from "vitest";
import { normalizeCode, stripTrailingLetter } from "./normalize-code";

describe("normalizeCode", () => {
  it("uppercases", () => {
    expect(normalizeCode("lob-en001")).toBe("LOB-EN001");
  });

  it("strips whitespace", () => {
    expect(normalizeCode(" LOB - EN001 ")).toBe("LOB-EN001");
  });

  it("converts unicode dash variants to an ASCII hyphen", () => {
    expect(normalizeCode("LOB–EN001")).toBe("LOB-EN001"); // en dash
    expect(normalizeCode("LOB—EN001")).toBe("LOB-EN001"); // em dash
    expect(normalizeCode("LOB−EN001")).toBe("LOB-EN001"); // minus sign
  });

  it("removes characters outside A-Z, 0-9 and hyphen", () => {
    expect(normalizeCode("LOB-EN001!")).toBe("LOB-EN001");
    expect(normalizeCode("LOB_EN001")).toBe("LOBEN001");
  });
});

describe("stripTrailingLetter", () => {
  it("strips a single trailing letter", () => {
    expect(stripTrailingLetter("LODT-EN000A")).toBe("LODT-EN000");
  });

  it("leaves a code with no trailing letter unchanged", () => {
    expect(stripTrailingLetter("LOB-EN001")).toBe("LOB-EN001");
  });

  it("does not strip more than one trailing letter", () => {
    expect(stripTrailingLetter("SDY-EN")).toBe("SDY-E");
  });
});
