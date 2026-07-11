import { describe, expect, it } from "vitest";
import { buildBackupJson, isSupportedBackupVersion, parseBackupJson, stringifyBackupJson } from "./json";
import type { CollectionBackupEntry } from "./types";

const sampleEntry: CollectionBackupEntry = {
  cardId: "11111111-1111-4111-8111-111111111111",
  ygoprodeckId: 46986414,
  cardPrintId: "22222222-2222-4222-8222-222222222222",
  setName: "Metal Raiders",
  setCode: "MRD-000",
  setRarity: "Ultra Rare",
  language: "fr",
  condition: "near_mint",
  quantity: 2,
  isFirstEdition: false,
  isFoil: false,
  purchasePrice: 12.5,
  estimatedPrice: null,
  purchasedAt: null,
  storageLocation: null,
  notes: null,
  createdAt: new Date().toISOString(),
};

describe("isSupportedBackupVersion", () => {
  it("accepts the current version and rejects others", () => {
    expect(isSupportedBackupVersion(1)).toBe(true);
    expect(isSupportedBackupVersion(2)).toBe(false);
    expect(isSupportedBackupVersion(0)).toBe(false);
  });
});

describe("buildBackupJson / parseBackupJson round-trip", () => {
  it("parses a backup it just built", () => {
    const backup = buildBackupJson({ locale: "fr", entries: [sampleEntry] });
    const text = stringifyBackupJson(backup);
    const parsed = parseBackupJson(text);
    expect(parsed.collection).toHaveLength(1);
    expect(parsed.collection[0].cardId).toBe(sampleEntry.cardId);
    expect(parsed.app).toBe("yugioh-card-tracker");
  });

  it("rejects malformed JSON", () => {
    expect(() => parseBackupJson("{not json")).toThrow("invalid_json");
  });

  it("rejects a future/unsupported version", () => {
    const backup = buildBackupJson({ locale: "fr", entries: [sampleEntry] });
    const tampered = { ...backup, version: 99 };
    expect(() => parseBackupJson(JSON.stringify(tampered))).toThrow("unsupported_version");
  });

  it("rejects a JSON document from a different app", () => {
    const backup = buildBackupJson({ locale: "fr", entries: [sampleEntry] });
    const tampered = { ...backup, app: "some-other-app" };
    expect(() => parseBackupJson(JSON.stringify(tampered))).toThrow();
  });

  it("rejects a document missing required fields", () => {
    expect(() => parseBackupJson(JSON.stringify({ version: 1 }))).toThrow();
  });
});
