import { describe, expect, it } from "vitest";
import { warpCardPerspective } from "./warp-perspective";
import { createMockCv, freshMockCvState } from "./mock-cv";
import type { OrderedCorners } from "./types";

const FAKE_CANVAS = {} as HTMLCanvasElement;
const CORNERS: OrderedCorners = [
  { x: 10, y: 10 },
  { x: 110, y: 10 },
  { x: 110, y: 160 },
  { x: 10, y: 160 },
];

describe("warpCardPerspective", () => {
  it("returns a Mat the caller owns (still live after the call)", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state);
    const src = cv.imread(FAKE_CANVAS);

    const dst = warpCardPerspective(cv, src, CORNERS, 708, 1032);

    expect(state.liveMatCount).toBeGreaterThan(0);
    src.delete();
    dst.delete();
    expect(state.liveMatCount).toBe(0);
  });

  it("deletes every intermediate Mat (coordinate Mats + transform), leaving only src and the returned dst live", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state);
    const src = cv.imread(FAKE_CANVAS);
    const beforeCount = state.liveMatCount;

    const dst = warpCardPerspective(cv, src, CORNERS, 708, 1032);

    // Exactly one net new live Mat (`dst`) beyond what existed before the call.
    expect(state.liveMatCount).toBe(beforeCount + 1);
    src.delete();
    dst.delete();
  });

  it("does not leak Mats across many repeated calls", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state);

    for (let i = 0; i < 20; i++) {
      const src = cv.imread(FAKE_CANVAS);
      const dst = warpCardPerspective(cv, src, CORNERS, 708, 1032);
      src.delete();
      dst.delete();
    }

    expect(state.liveMatCount).toBe(0);
  });
});
