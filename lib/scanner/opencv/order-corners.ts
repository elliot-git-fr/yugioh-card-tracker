import type { OrderedCorners, Point } from "./types";

/**
 * Orders four arbitrary (unordered) quadrilateral corners into
 * top-left/top-right/bottom-right/bottom-left. Uses the standard
 * sum/difference technique (as in pyimagesearch's four-point transform):
 * for an axis-aligned or slightly-rotated rectangle, `x + y` is smallest at
 * the top-left and largest at the bottom-right, while `x - y` is largest at
 * the top-right and smallest at the bottom-left. This stays correct for
 * cards photographed at a moderate tilt (the common real-world case) since
 * a small rotation never flips which corner has the extreme sum/difference;
 * it only breaks down near a 45° rotation, well beyond what a user framing
 * a card in the capture overlay would produce.
 */
export function orderCorners(points: Point[]): OrderedCorners {
  if (points.length !== 4) {
    throw new Error(`orderCorners requires exactly 4 points, got ${points.length}`);
  }

  const sums = points.map((p) => p.x + p.y);
  const diffs = points.map((p) => p.x - p.y);

  const topLeft = points[sums.indexOf(Math.min(...sums))];
  const bottomRight = points[sums.indexOf(Math.max(...sums))];
  const topRight = points[diffs.indexOf(Math.max(...diffs))];
  const bottomLeft = points[diffs.indexOf(Math.min(...diffs))];

  return [topLeft, topRight, bottomRight, bottomLeft];
}
