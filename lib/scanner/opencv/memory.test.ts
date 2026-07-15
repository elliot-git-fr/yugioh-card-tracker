import { describe, expect, it } from "vitest";
import { findCandidateQuads } from "./find-candidate-quads";
import { warpCardPerspective } from "./warp-perspective";
import { orderCorners } from "./order-corners";
import { createMockCv, freshMockCvState } from "./mock-cv";

const FAKE_CANVAS = {} as HTMLCanvasElement;
const QUAD_A = [10, 10, 110, 10, 110, 160, 10, 160];

/**
 * Phase 9 requirement: after many successive scans, memory must not drift.
 * Simulates 20 full detect+rectify cycles (the OpenCV.js part of one scan
 * each) against the mock Cv and asserts the live-Mat count returns to
 * exactly zero every time — a real leak (a forgotten `.delete()` on any
 * intermediate Mat) would show up as a monotonically growing count instead.
 */
describe("OpenCV Mat lifecycle across repeated scans", () => {
  it("returns to zero live Mats after each of 20 successive detect+rectify cycles, with no drift", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state, [QUAD_A]);
    const liveCountsAfterEachScan: number[] = [];

    for (let i = 0; i < 20; i++) {
      const src = cv.imread(FAKE_CANVAS);
      const { quads } = findCandidateQuads(cv, src);
      const ordered = orderCorners(quads[0]);
      const rectified = warpCardPerspective(cv, src, ordered, 708, 1032);

      rectified.delete();
      src.delete();
      liveCountsAfterEachScan.push(state.liveMatCount);
    }

    expect(liveCountsAfterEachScan.every((count) => count === 0)).toBe(true);
    // totalMatsCreated should grow linearly (proportional to scans), not
    // superlinearly — a real leak would also tend to slow allocation down
    // over time, but the authoritative check is liveMatCount staying at 0.
    expect(state.totalMatsCreated).toBeGreaterThan(0);
  });

  it("still returns to zero live Mats even when a scan finds no usable quad (fallback path never allocates without cleaning up)", () => {
    const state = freshMockCvState();
    const cv = createMockCv(state, []); // no contours found at all
    for (let i = 0; i < 20; i++) {
      const src = cv.imread(FAKE_CANVAS);
      findCandidateQuads(cv, src);
      src.delete();
    }
    expect(state.liveMatCount).toBe(0);
  });
});
