export type Point = { x: number; y: number };

/** Four corners in TL, TR, BR, BL order — see order-corners.ts. */
export type OrderedCorners = [Point, Point, Point, Point];

export type ScoredQuad = {
  points: Point[];
  score: number;
  area: number;
  rectangularity: number;
  aspectRatioScore: number;
  centerProximity: number;
  coverage: number;
};

export type CardDetectionDebugInfo = {
  resizedCanvas: HTMLCanvasElement;
  /** Raw Canny edge map. */
  edgesCanvas: HTMLCanvasElement;
  /** Every candidate quad (thin) plus the chosen one (thick), drawn over the analysis frame. */
  quadOverlayCanvas: HTMLCanvasElement;
  contourCount: number;
  candidateQuadCount: number;
};

export type CardDetectionResult = {
  /** Ordered TL/TR/BR/BL corners in the *original* (full-resolution) image's coordinate space, or null if no reliable quad was found. */
  quad: OrderedCorners | null;
  score: number | null;
  debug?: CardDetectionDebugInfo;
};

export type RectifiedCardResult = {
  image: Blob;
  corners: Point[];
  confidence: number;
  usedFallback: boolean;
};

/**
 * Minimal shape of the OpenCV.js runtime we actually use — the bundled
 * `@techstark/opencv-js` typings model the entire OpenCV C++ API surface via
 * a huge generated namespace that's awkward to thread through an awaited
 * dynamic import's resolved value; a small local interface for the handful
 * of functions this codebase calls is clearer and just as safe, and doubles
 * as the shape our tests mock in lib/scanner/opencv/*.test.ts.
 */
export interface CvMat {
  delete(): void;
  data32S: Int32Array;
  rows: number;
  cols: number;
}

export interface CvMatVector {
  size(): number;
  get(i: number): CvMat;
  delete(): void;
}

export interface Cv {
  Mat: new (...args: unknown[]) => CvMat;
  MatVector: new () => CvMatVector;
  Size: new (width: number, height: number) => unknown;
  Scalar: new (...values: number[]) => unknown;
  imread(canvas: HTMLCanvasElement): CvMat;
  imshow(canvas: HTMLCanvasElement, mat: CvMat): void;
  cvtColor(src: CvMat, dst: CvMat, code: number): void;
  GaussianBlur(src: CvMat, dst: CvMat, ksize: unknown, sigmaX: number): void;
  Canny(src: CvMat, dst: CvMat, threshold1: number, threshold2: number): void;
  findContours(image: CvMat, contours: CvMatVector, hierarchy: CvMat, mode: number, method: number): void;
  approxPolyDP(curve: CvMat, approxCurve: CvMat, epsilon: number, closed: boolean): void;
  arcLength(curve: CvMat, closed: boolean): number;
  isContourConvex(contour: CvMat): boolean;
  contourArea(contour: CvMat): number;
  getPerspectiveTransform(src: CvMat, dst: CvMat): CvMat;
  warpPerspective(src: CvMat, dst: CvMat, M: CvMat, dsize: unknown, flags?: number, borderMode?: number, borderValue?: unknown): void;
  matFromArray(rows: number, cols: number, type: number, array: number[]): CvMat;
  COLOR_RGBA2GRAY: number;
  RETR_LIST: number;
  CHAIN_APPROX_SIMPLE: number;
  INTER_LINEAR: number;
  BORDER_CONSTANT: number;
  CV_32FC2: number;
  onRuntimeInitialized?: () => void;
}
