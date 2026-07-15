import { describe, expect, it } from "vitest";
import { extractSetCode } from "./extract-set-code";

describe("extractSetCode", () => {
  it("extracts a clean standard set code", () => {
    expect(extractSetCode("LOB-EN001")).toBe("LOB-EN001");
    expect(extractSetCode("RA01-FR001")).toBe("RA01-FR001");
    expect(extractSetCode("MP23-EN250")).toBe("MP23-EN250");
  });

  it("is case-insensitive and ignores surrounding noise", () => {
    expect(extractSetCode("  lob-en001  ")).toBe("LOB-EN001");
    expect(extractSetCode("Code: LOB-EN001!")).toBe("LOB-EN001");
  });

  it("corrects O/0 confusion only inside the numeric suffix", () => {
    expect(extractSetCode("LOB-ENOO1")).toBe("LOB-EN001");
  });

  it("keeps an optional trailing letter on the numeric suffix", () => {
    expect(extractSetCode("LODT-EN000A")).toBe("LODT-EN000A");
  });

  it("returns null for text with no plausible set code", () => {
    expect(extractSetCode("Dark Magician")).toBeNull();
    expect(extractSetCode("")).toBeNull();
    expect(extractSetCode("just some words")).toBeNull();
  });
});
