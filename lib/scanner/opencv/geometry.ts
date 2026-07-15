import type { Point } from "./types";

/** A Yu-Gi-Oh! card is 59mm x 86mm. */
export const CARD_ASPECT_RATIO = 59 / 86;

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Shoelace formula — works for any simple (non-self-intersecting) polygon, convex or not. */
export function polygonArea(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

export function centroid(points: Point[]): Point {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/** Interior angle at `curr`, in degrees, given its two neighbors along the polygon. */
function angleAtVertex(prev: Point, curr: Point, next: Point): number {
  const v1 = { x: prev.x - curr.x, y: prev.y - curr.y };
  const v2 = { x: next.x - curr.x, y: next.y - curr.y };
  const dot = v1.x * v2.x + v1.y * v2.y;
  const mag = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
  if (mag === 0) return 0;
  const cos = Math.max(-1, Math.min(1, dot / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * 1.0 for a perfect rectangle (all four interior angles at 90°), decreasing
 * as the average deviation from 90° grows — a skewed/sheared quadrilateral
 * (as opposed to one seen under normal camera perspective) scores lower.
 */
export function rectangularityScore(points: Point[]): number {
  if (points.length !== 4) return 0;
  const deviations = points.map((_, i) => {
    const prev = points[(i + 3) % 4];
    const curr = points[i];
    const next = points[(i + 1) % 4];
    return Math.abs(90 - angleAtVertex(prev, curr, next));
  });
  const avgDeviation = deviations.reduce((a, b) => a + b, 0) / deviations.length;
  return Math.max(0, 1 - avgDeviation / 45);
}

/**
 * Measured width/height of a quadrilateral, assuming the point order is
 * TL/TR/BR/BL (see order-corners.ts) — averages both opposite side pairs so
 * a slight camera-angle skew doesn't bias the estimate toward one side.
 */
export function measuredAspectRatio(orderedPoints: [Point, Point, Point, Point]): number {
  const [tl, tr, br, bl] = orderedPoints;
  const width = (distance(tl, tr) + distance(bl, br)) / 2;
  const height = (distance(tl, bl) + distance(tr, br)) / 2;
  if (height === 0) return 0;
  return width / height;
}

/** 1.0 when the measured ratio exactly matches a card's 59/86 ratio, decreasing with relative deviation. */
export function aspectRatioScore(ratio: number, target: number = CARD_ASPECT_RATIO): number {
  const relativeDeviation = Math.abs(ratio - target) / target;
  return Math.max(0, 1 - relativeDeviation / 0.5);
}

/** 1.0 when the quad is centered in the frame, decreasing linearly to 0 at the image's half-diagonal distance. */
export function centerProximityScore(points: Point[], imageWidth: number, imageHeight: number): number {
  const c = centroid(points);
  const imageCenter = { x: imageWidth / 2, y: imageHeight / 2 };
  const halfDiagonal = Math.hypot(imageWidth, imageHeight) / 2;
  if (halfDiagonal === 0) return 0;
  return Math.max(0, 1 - distance(c, imageCenter) / halfDiagonal);
}

/**
 * How much of the analysis frame the quad fills. The frame fed into
 * detection is already the user's card-framing overlay, so a well-detected
 * card should cover most of it — this saturates at 1.0 once the quad covers
 * `saturateAt` of the frame, rather than only rewarding a full 100% match.
 */
export function coverageScore(area: number, imageWidth: number, imageHeight: number, saturateAt = 0.9): number {
  const imageArea = imageWidth * imageHeight;
  if (imageArea === 0) return 0;
  return Math.max(0, Math.min(1, area / imageArea / saturateAt));
}
