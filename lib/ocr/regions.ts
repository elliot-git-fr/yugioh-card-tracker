export type RegionPct = { name: string; xMin: number; xMax: number; yMin: number; yMax: number };

/**
 * Several candidate name-banner positions, tried in order until one gives a
 * confident result — card layouts vary enough (older frames, pendulum
 * cards, different border art) that a single fixed y-range misses often.
 */
export const NAME_REGION_VARIANTS: RegionPct[] = [
  { name: "topStandard", xMin: 0.05, xMax: 0.95, yMin: 0.02, yMax: 0.15 },
  { name: "topLower", xMin: 0.05, xMax: 0.95, yMin: 0.04, yMax: 0.17 },
  { name: "topLowest", xMin: 0.05, xMax: 0.95, yMin: 0.06, yMax: 0.2 },
];

/**
 * Candidate print/set-code positions, tried in this order. On the large
 * majority of real Yu-Gi-Oh! prints (both EN and FR), the print code (e.g.
 * "LOB-EN001", "LOB-FR001") sits at the **bottom-left** of the card's effect-
 * text box; the bottom-right in that same band is either the monster's
 * ATK/DEF line or blank frame art for spells/traps, so trying bottom-right
 * first (as an earlier version of this file did) wastes attempts on the
 * wrong side for most cards. Bottom-right is kept only as a last-resort
 * fallback for the small minority of layouts that do place it there.
 */
export const CODE_REGION_VARIANTS: RegionPct[] = [
  { name: "bottomLeftWide", xMin: 0.05, xMax: 0.55, yMin: 0.77, yMax: 0.95 },
  { name: "bottomLeftTight", xMin: 0.06, xMax: 0.42, yMin: 0.8, yMax: 0.93 },
  { name: "bottomCenter", xMin: 0.28, xMax: 0.72, yMin: 0.78, yMax: 0.94 },
  { name: "bottomRightFallback", xMin: 0.43, xMax: 0.98, yMin: 0.77, yMax: 0.91 },
];

export function extractRegion(source: HTMLCanvasElement, region: RegionPct): HTMLCanvasElement {
  const sx = Math.round(region.xMin * source.width);
  const sy = Math.round(region.yMin * source.height);
  const sWidth = Math.max(1, Math.round((region.xMax - region.xMin) * source.width));
  const sHeight = Math.max(1, Math.round((region.yMax - region.yMin) * source.height));

  const canvas = document.createElement("canvas");
  canvas.width = sWidth;
  canvas.height = sHeight;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.drawImage(source, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);
  return canvas;
}
