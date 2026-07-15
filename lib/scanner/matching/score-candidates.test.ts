import { describe, expect, it } from "vitest";
import { resolveMatch, scoreCandidate, scoreCandidates } from "./score-candidates";

const noSignals = {
  codeExact: false,
  codeNormalizedExact: false,
  nameFrExact: false,
  nameEnExact: false,
  namePrefix: false,
  nameSimilarity: 0,
};

describe("scoreCandidate", () => {
  it("scores an exact code match highest, above the normalized-code tier", () => {
    expect(scoreCandidate({ ...noSignals, codeExact: true })).toBe(120);
    expect(scoreCandidate({ ...noSignals, codeNormalizedExact: true })).toBe(110);
  });

  it("prefers codeExact over codeNormalizedExact when somehow both are set", () => {
    expect(scoreCandidate({ ...noSignals, codeExact: true, codeNormalizedExact: true })).toBe(120);
  });

  it("scores exact French name above exact English name", () => {
    expect(scoreCandidate({ ...noSignals, nameFrExact: true })).toBe(90);
    expect(scoreCandidate({ ...noSignals, nameEnExact: true })).toBe(85);
  });

  it("scores a prefix match at 65", () => {
    expect(scoreCandidate({ ...noSignals, namePrefix: true })).toBe(65);
  });

  it("scales fuzzy similarity up to 65 below the high-similarity threshold (0.92)", () => {
    expect(scoreCandidate({ ...noSignals, nameSimilarity: 0.8 })).toBe(52);
    expect(scoreCandidate({ ...noSignals, nameSimilarity: 0.92 })).toBe(65);
  });

  it("scales similarity at/above 0.92 up to 82, high enough to eventually resolve by name alone", () => {
    expect(scoreCandidate({ ...noSignals, nameSimilarity: 1 })).toBe(82);
    expect(scoreCandidate({ ...noSignals, nameSimilarity: 0.96 })).toBe(73);
  });

  it("adds a coherence bonus when code and name agree", () => {
    expect(scoreCandidate({ ...noSignals, codeExact: true, nameEnExact: true })).toBe(120 + 85 + 25);
  });

  it("adds no bonus and no penalty in the ambiguous middle ground (some similarity, but below the agreement threshold)", () => {
    expect(scoreCandidate({ ...noSignals, codeExact: true, nameSimilarity: 0.3 })).toBe(120 + Math.round(0.3 * 65));
  });

  it("applies an incoherence penalty when a matched code's name signals actively disagree", () => {
    const withoutCode = scoreCandidate({ ...noSignals, nameSimilarity: 0.05 });
    const withCode = scoreCandidate({ ...noSignals, codeExact: true, nameSimilarity: 0.05 });
    expect(withCode).toBe(120 + Math.round(0.05 * 65) - 60);
    expect(withCode).toBeLessThan(120 + withoutCode);
  });

  it("never returns a negative score", () => {
    expect(scoreCandidate({ ...noSignals, codeNormalizedExact: false, nameSimilarity: 0 })).toBe(0);
  });
});

describe("scoreCandidates", () => {
  it("sorts by score descending, drops below-floor noise, and caps at 5", () => {
    const inputs = [
      { card: "code-exact", signals: { ...noSignals, codeExact: true } }, // 120
      { card: "code-normalized", signals: { ...noSignals, codeNormalizedExact: true } }, // 110
      { card: "name-fr", signals: { ...noSignals, nameFrExact: true } }, // 90
      { card: "name-en", signals: { ...noSignals, nameEnExact: true } }, // 85
      { card: "high-sim", signals: { ...noSignals, nameSimilarity: 0.95 } }, // ~71
      { card: "prefix", signals: { ...noSignals, namePrefix: true } }, // 65 — dropped by the 5-candidate cap
      { card: "noise-1", signals: { ...noSignals, nameSimilarity: 0.3 } }, // ~20 — below the noise floor
      { card: "noise-2", signals: { ...noSignals, nameSimilarity: 0.1 } }, // ~7 — below the noise floor
    ];
    const result = scoreCandidates(inputs);
    expect(result.map((r) => r.card)).toEqual(["code-exact", "code-normalized", "name-fr", "name-en", "high-sim"]);
    expect(result.map((r) => r.score)).toEqual([...result.map((r) => r.score)].sort((a, b) => b - a));
  });

  it("returns an empty list when every candidate falls below the minimum score floor — no incoherent guesses shown", () => {
    const inputs = Array.from({ length: 3 }, (_, i) => ({ card: `noise-${i}`, signals: { ...noSignals, nameSimilarity: 0.1 } }));
    expect(scoreCandidates(inputs)).toEqual([]);
  });
});

describe("resolveMatch", () => {
  it("auto-resolves a clear high-confidence single winner (e.g. exact code)", () => {
    const result = resolveMatch([
      { card: "a", score: 120 },
      { card: "b", score: 10 },
    ]);
    expect(result.resolved).toBe("a");
    expect(result.ambiguous).toBe(false);
  });

  it("resolves on an exact name match alone when there's no runner-up", () => {
    const result = resolveMatch([{ card: "a", score: 85 }]);
    expect(result.resolved).toBe("a");
  });

  it("marks ambiguous when the top score is below the resolve threshold", () => {
    const result = resolveMatch([{ card: "a", score: 60 }]);
    expect(result.resolved).toBeNull();
    expect(result.ambiguous).toBe(true);
  });

  it("marks ambiguous when the top two candidates are too close", () => {
    const result = resolveMatch([
      { card: "a", score: 90 },
      { card: "b", score: 80 },
    ]);
    expect(result.resolved).toBeNull();
    expect(result.ambiguous).toBe(true);
  });

  it("handles an empty candidate list without being ambiguous", () => {
    const result = resolveMatch([]);
    expect(result).toEqual({ candidates: [], resolved: null, ambiguous: false });
  });

  it("resolves a single strong candidate with no runner-up", () => {
    const result = resolveMatch([{ card: "only", score: 90 }]);
    expect(result.resolved).toBe("only");
  });
});

describe("resolveMatch — reliable name-only resolution (no code at all)", () => {
  it("resolves a French exact name match alone, with no code and a distant runner-up", () => {
    const best = scoreCandidate({ ...noSignals, nameFrExact: true });
    const result = resolveMatch([
      { card: "a", score: best },
      { card: "b", score: 20 },
    ]);
    expect(result.resolved).toBe("a");
  });

  it("resolves an English exact name match alone, with no code and a distant runner-up", () => {
    const best = scoreCandidate({ ...noSignals, nameEnExact: true });
    const result = resolveMatch([
      { card: "a", score: best },
      { card: "b", score: 20 },
    ]);
    expect(result.resolved).toBe("a");
  });

  it("resolves a very high fuzzy similarity match alone, with no code and no runner-up", () => {
    const best = scoreCandidate({ ...noSignals, nameSimilarity: 0.99 });
    const result = resolveMatch([{ card: "a", score: best }]);
    expect(result.resolved).toBe("a");
  });

  it("does NOT resolve a merely close fuzzy similarity (just above the high-similarity floor) alone", () => {
    const best = scoreCandidate({ ...noSignals, nameSimilarity: 0.93 });
    const result = resolveMatch([{ card: "a", score: best }]);
    expect(result.resolved).toBeNull();
    expect(result.ambiguous).toBe(true);
  });

  it("does NOT resolve a plain prefix match alone, even with no runner-up", () => {
    const best = scoreCandidate({ ...noSignals, namePrefix: true });
    const result = resolveMatch([{ card: "a", score: best }]);
    expect(result.resolved).toBeNull();
  });

  it("stays ambiguous when the margin over a second name-only candidate is too small", () => {
    const best = scoreCandidate({ ...noSignals, nameFrExact: true }); // 90
    const second = scoreCandidate({ ...noSignals, nameEnExact: true }); // 85, margin only 5
    const result = resolveMatch([
      { card: "a", score: best },
      { card: "b", score: second },
    ]);
    expect(result.resolved).toBeNull();
    expect(result.ambiguous).toBe(true);
  });

  it("never resolves a code match whose own name signal actively contradicts it, even though the raw code score is high", () => {
    const contradicting = scoreCandidate({ ...noSignals, codeExact: true, nameSimilarity: 0.05 });
    const result = resolveMatch([{ card: "a", score: contradicting }]);
    expect(result.resolved).toBeNull();
    expect(result.ambiguous).toBe(true);
  });
});
