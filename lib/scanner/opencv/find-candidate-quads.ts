import type { Cv, CvMat, Point } from "./types";

const BLUR_KERNEL = 5;
const CANNY_THRESHOLD_LOW = 50;
const CANNY_THRESHOLD_HIGH = 150;
/** Fraction of the contour's perimeter used as the approxPolyDP epsilon — the standard "reasonable" value for reducing a contour down to its corner points. */
const APPROX_POLY_EPSILON_RATIO = 0.02;

/**
 * Runs the OpenCV contour pipeline (grayscale → blur → Canny edges → find
 * contours → polygon approximation → convex-quad filter) against an
 * already-loaded source Mat and returns every convex quadrilateral found, in
 * `src`'s own pixel coordinates. Deliberately takes zero DOM/canvas
 * dependency — only `cv` and a Mat — so it's usable directly against a
 * mocked `Cv` in tests (see find-candidate-quads.test.ts and memory.test.ts)
 * without needing a browser.
 *
 * Owns and deletes every intermediate Mat it creates (gray, blurred, edges,
 * hierarchy, each contour, each approximation) before returning — `src`
 * itself is caller-owned and is never deleted here.
 */
export type CandidateQuadsResult = { quads: Point[][]; totalContoursScanned: number };

export function findCandidateQuads(cv: Cv, src: CvMat): CandidateQuadsResult {
  const gray = new cv.Mat();
  const blurred = new cv.Mat();
  const edges = new cv.Mat();
  const contours = new cv.MatVector();
  const hierarchy = new cv.Mat();
  const candidates: Point[][] = [];
  let totalContoursScanned = 0;

  try {
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blurred, new cv.Size(BLUR_KERNEL, BLUR_KERNEL), 0);
    cv.Canny(blurred, edges, CANNY_THRESHOLD_LOW, CANNY_THRESHOLD_HIGH);
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
    totalContoursScanned = contours.size();

    for (let i = 0; i < totalContoursScanned; i++) {
      const contour = contours.get(i);
      const approx = new cv.Mat();
      try {
        const perimeter = cv.arcLength(contour, true);
        cv.approxPolyDP(contour, approx, APPROX_POLY_EPSILON_RATIO * perimeter, true);
        if (approx.rows === 4 && cv.isContourConvex(approx)) {
          const points: Point[] = [];
          for (let r = 0; r < 4; r++) {
            points.push({ x: approx.data32S[r * 2], y: approx.data32S[r * 2 + 1] });
          }
          candidates.push(points);
        }
      } finally {
        approx.delete();
        contour.delete();
      }
    }
  } finally {
    gray.delete();
    blurred.delete();
    edges.delete();
    contours.delete();
    hierarchy.delete();
  }

  return { quads: candidates, totalContoursScanned };
}
