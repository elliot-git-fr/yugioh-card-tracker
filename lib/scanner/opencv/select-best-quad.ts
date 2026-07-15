import { aspectRatioScore, centerProximityScore, coverageScore, polygonArea, rectangularityScore, measuredAspectRatio } from "./geometry";
import { orderCorners } from "./order-corners";
import type { Point, ScoredQuad } from "./types";

/** Reject contours covering less than this fraction of the analysis frame — too small to plausibly be the whole card, more likely background noise/texture. */
const MIN_AREA_RATIO = 0.15;
/** Reject quads whose measured width/height ratio is nowhere near a card's — catches squares, slivers, and other clearly-wrong shapes before they're even scored. */
const MIN_PLAUSIBLE_RATIO = 0.4;
const MAX_PLAUSIBLE_RATIO = 1.05;

const WEIGHTS = {
  area: 0.15,
  rectangularity: 0.25,
  aspectRatio: 0.3,
  centerProximity: 0.15,
  coverage: 0.15,
};

function isRatioPlausible(ratio: number): boolean {
  // A quad can be detected in either orientation (portrait or, rarely,
  // rotated ~90°), so accept the ratio or its reciprocal.
  return (
    (ratio >= MIN_PLAUSIBLE_RATIO && ratio <= MAX_PLAUSIBLE_RATIO) ||
    (1 / ratio >= MIN_PLAUSIBLE_RATIO && 1 / ratio <= MAX_PLAUSIBLE_RATIO)
  );
}

/** Scores one quadrilateral candidate — does not order or reject it, that's the caller's job. */
export function scoreQuad(points: Point[], imageWidth: number, imageHeight: number): ScoredQuad {
  const area = polygonArea(points);
  const ordered = orderCorners(points);
  const ratio = measuredAspectRatio(ordered);
  const rectangularity = rectangularityScore(points);
  const aspectRatioScoreValue = aspectRatioScore(ratio);
  const centerProximity = centerProximityScore(points, imageWidth, imageHeight);
  const coverage = coverageScore(area, imageWidth, imageHeight);

  const score =
    WEIGHTS.area * Math.min(1, area / (imageWidth * imageHeight * MIN_AREA_RATIO)) +
    WEIGHTS.rectangularity * rectangularity +
    WEIGHTS.aspectRatio * aspectRatioScoreValue +
    WEIGHTS.centerProximity * centerProximity +
    WEIGHTS.coverage * coverage;

  return { points, score, area, rectangularity, aspectRatioScore: aspectRatioScoreValue, centerProximity, coverage };
}

/**
 * Picks the best card-shaped quadrilateral among the raw 4-point contours
 * OpenCV found — never just the largest contour: a big but non-rectangular
 * or off-center blob (a shadow, the play mat, a hand) is rejected in favor
 * of a smaller but genuinely card-shaped candidate. Returns null if nothing
 * clears the minimum area/ratio bar at all (Phase 6 fallback territory).
 */
export function selectBestQuad(candidates: Point[][], imageWidth: number, imageHeight: number): ScoredQuad | null {
  const imageArea = imageWidth * imageHeight;
  if (imageArea === 0) return null;

  const plausible = candidates.filter((points) => {
    if (points.length !== 4) return false;
    const area = polygonArea(points);
    if (area / imageArea < MIN_AREA_RATIO) return false;
    const ratio = measuredAspectRatio(orderCorners(points));
    return isRatioPlausible(ratio);
  });

  if (plausible.length === 0) return null;

  const scored = plausible.map((points) => scoreQuad(points, imageWidth, imageHeight));
  scored.sort((a, b) => b.score - a.score);
  return scored[0];
}
