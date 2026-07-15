import { loadOpenCv } from "./load-opencv";
import { findCandidateQuads } from "./find-candidate-quads";
import { selectBestQuad } from "./select-best-quad";
import { orderCorners } from "./order-corners";
import { resizeForAnalysis } from "./canvas-utils";
import type { CardDetectionResult, Cv, Point } from "./types";

/** Analysis runs on a downscaled copy — contour detection doesn't need full camera resolution, and this keeps it fast on mobile (Phase 9). */
const ANALYSIS_MAX_DIMENSION = 500;

function scalePoints(points: Point[], scale: number): Point[] {
  return points.map((p) => ({ x: p.x / scale, y: p.y / scale }));
}

/** Dev-only: draws candidate quads (thin) and the chosen one (thick) over the analysis frame, purely for the debug panel — never touches the production detection result. */
function drawDebugOverlay(analysisCanvas: HTMLCanvasElement, candidates: Point[][], chosen: Point[] | null): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = analysisCanvas.width;
  canvas.height = analysisCanvas.height;
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  context.drawImage(analysisCanvas, 0, 0);

  function drawQuad(ctx: CanvasRenderingContext2D, points: Point[], color: string, lineWidth: number) {
    if (points.length === 0) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.stroke();
  }

  for (const candidate of candidates) drawQuad(context, candidate, "rgba(255,255,0,0.6)", 1);
  if (chosen) drawQuad(context, chosen, "rgba(0,255,0,0.95)", 3);

  return canvas;
}

export async function detectCardQuad(sourceCanvas: HTMLCanvasElement, options?: { debug?: boolean }): Promise<CardDetectionResult> {
  const cv = await loadOpenCv();
  const { canvas: analysisCanvas, scale } = resizeForAnalysis(sourceCanvas, ANALYSIS_MAX_DIMENSION);

  const src = cv.imread(analysisCanvas);
  let candidates: Point[][] = [];
  let totalContoursScanned = 0;
  try {
    const found = findCandidateQuads(cv, src);
    candidates = found.quads;
    totalContoursScanned = found.totalContoursScanned;
  } finally {
    src.delete();
  }

  const best = selectBestQuad(candidates, analysisCanvas.width, analysisCanvas.height);
  const quad = best ? orderCorners(scalePoints(best.points, scale)) : null;

  const result: CardDetectionResult = { quad, score: best?.score ?? null };

  if (options?.debug) {
    result.debug = {
      resizedCanvas: analysisCanvas,
      edgesCanvas: computeDebugEdges(cv, analysisCanvas),
      quadOverlayCanvas: drawDebugOverlay(analysisCanvas, candidates, best?.points ?? null),
      contourCount: totalContoursScanned,
      candidateQuadCount: candidates.length,
    };
  }

  console.info("[scanner] contours", { totalContoursScanned, candidateQuadCount: candidates.length });
  console.info("[scanner] selected-quad", { found: !!quad, score: best?.score ?? null });

  return result;
}

/** Dev-only: a plain Canny edge map for the debug panel — deletes its own Mats immediately, independent of findCandidateQuads' internal (and already-tested) Mat lifecycle. */
function computeDebugEdges(cv: Cv, analysisCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const src = cv.imread(analysisCanvas);
  const gray = new cv.Mat();
  const blurred = new cv.Mat();
  const edges = new cv.Mat();
  const out = document.createElement("canvas");
  out.width = analysisCanvas.width;
  out.height = analysisCanvas.height;
  try {
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);
    cv.Canny(blurred, edges, 50, 150);
    cv.imshow(out, edges);
  } finally {
    src.delete();
    gray.delete();
    blurred.delete();
    edges.delete();
  }
  return out;
}
