import { describe, expect, it } from "vitest";
import { findCandidateQuads } from "./find-candidate-quads";
import { createMockCv, freshMockCvState } from "./mock-cv";

const QUAD_A = [0, 0, 100, 0, 100, 150, 0, 150];
const TRIANGLE = [0, 0, 50, 0, 25, 50];
// findCandidateQuads never touches the canvas itself (only `cv.imread`
// does, and the mock ignores its argument) — a plain cast avoids any
// dependency on a real DOM, which Vitest's "node" test environment doesn't
// provide.
const FAKE_CANVAS = {} as HTMLCanvasElement;

describe("findCandidateQuads", () => {
  it("returns every convex 4-point contour as a candidate quad", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state, [QUAD_A]);
    const src = cv.imread(FAKE_CANVAS);

    const result = findCandidateQuads(cv, src);

    expect(result.quads).toHaveLength(1);
    expect(result.totalContoursScanned).toBe(1);
    expect(result.quads[0]).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 150 },
      { x: 0, y: 150 },
    ]);
    src.delete();
  });

  it("skips contours that don't approximate to exactly 4 points", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state, [TRIANGLE, QUAD_A]);
    const src = cv.imread(FAKE_CANVAS);

    const result = findCandidateQuads(cv, src);

    expect(result.quads).toHaveLength(1);
    expect(result.totalContoursScanned).toBe(2);
    src.delete();
  });

  it("skips non-convex quads", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state, [QUAD_A], () => false);
    const src = cv.imread(FAKE_CANVAS);

    expect(findCandidateQuads(cv, src).quads).toHaveLength(0);
    src.delete();
  });

  it("deletes every intermediate Mat it creates, leaving only the caller-owned src Mat live", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state, [QUAD_A, TRIANGLE, QUAD_A]);
    const src = cv.imread(FAKE_CANVAS);
    const beforeCount = state.liveMatCount;

    findCandidateQuads(cv, src);

    // Only `src` (created before the call, still owned by the caller) should remain live.
    expect(state.liveMatCount).toBe(beforeCount);
    src.delete();
    expect(state.liveMatCount).toBe(0);
  });

  it("does not leak Mats across many repeated calls", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state, [QUAD_A, TRIANGLE]);

    for (let i = 0; i < 20; i++) {
      const src = cv.imread(FAKE_CANVAS);
      findCandidateQuads(cv, src);
      src.delete();
    }

    expect(state.liveMatCount).toBe(0);
  });
});
