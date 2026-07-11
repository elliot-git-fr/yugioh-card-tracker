import { describe, expect, it } from "vitest";
import { detectColumnMapping, normalizeCondition, normalizeLanguage } from "./normalize";

describe("normalizeLanguage", () => {
  it("accepts canonical values as-is", () => {
    expect(normalizeLanguage("fr")).toBe("fr");
    expect(normalizeLanguage("en")).toBe("en");
  });

  it("maps common French/English spellings", () => {
    expect(normalizeLanguage("French")).toBe("fr");
    expect(normalizeLanguage("Français")).toBe("fr");
    expect(normalizeLanguage("English")).toBe("en");
    expect(normalizeLanguage("Anglais")).toBe("en");
    expect(normalizeLanguage("Japanese")).toBe("ja");
    expect(normalizeLanguage("JP")).toBe("ja");
  });

  it("is case-insensitive and trims whitespace", () => {
    expect(normalizeLanguage("  FR  ")).toBe("fr");
  });

  it("returns null for empty or unrecognized values", () => {
    expect(normalizeLanguage("")).toBeNull();
    expect(normalizeLanguage(undefined)).toBeNull();
    expect(normalizeLanguage("klingon")).toBeNull();
  });
});

describe("normalizeCondition", () => {
  it("accepts canonical values as-is", () => {
    expect(normalizeCondition("near_mint")).toBe("near_mint");
  });

  it("maps common abbreviations and French labels", () => {
    expect(normalizeCondition("NM")).toBe("near_mint");
    expect(normalizeCondition("Light Played")).toBe("light_played");
    expect(normalizeCondition("bon")).toBe("good");
  });

  it("returns null for unrecognized values", () => {
    expect(normalizeCondition("pristine")).toBeNull();
    expect(normalizeCondition(null)).toBeNull();
  });
});

describe("detectColumnMapping", () => {
  it("detects the app's common French/English header spellings", () => {
    const mapping = detectColumnMapping(["name", "set", "rarity", "qty", "purchase_price", "notes"]);
    expect(mapping.cardName).toBe("name");
    expect(mapping.setName).toBe("set");
    expect(mapping.rarity).toBe("rarity");
    expect(mapping.quantity).toBe("qty");
    expect(mapping.purchasePrice).toBe("purchase_price");
    expect(mapping.notes).toBe("notes");
  });

  it("detects French header spellings", () => {
    const mapping = detectColumnMapping(["nom", "set_name", "quantity"]);
    expect(mapping.cardName).toBe("nom");
    expect(mapping.setName).toBe("set_name");
    expect(mapping.quantity).toBe("quantity");
  });

  it("leaves unmapped fields undefined", () => {
    const mapping = detectColumnMapping(["mystery_column"]);
    expect(mapping.cardName).toBeUndefined();
  });
});
