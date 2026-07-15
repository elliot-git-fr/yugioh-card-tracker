/**
 * Test-only fake `Cv` implementation — not imported by any production code.
 * Shared by lib/scanner/opencv/*.test.ts so the actual Mat-graph logic
 * (find-candidate-quads.ts, warp-perspective.ts) can be exercised and its
 * cv.Mat allocation/deletion discipline verified without a real OpenCV.js
 * runtime or a browser (OpenCV.js is effectively impossible to run inside
 * Vitest's Node environment — no WASM/canvas host there).
 */
import type { Cv, CvMat, CvMatVector } from "./types";

export type MockCvState = { liveMatCount: number; totalMatsCreated: number };

export function freshMockCvState(): MockCvState {
  return { liveMatCount: 0, totalMatsCreated: 0 };
}

class FakeMat implements CvMat {
  data32S: Int32Array;
  rows: number;
  cols: number;
  #state: MockCvState;
  #deleted = false;

  constructor(state: MockCvState, rows = 0, cols = 0, data: number[] = []) {
    this.#state = state;
    this.rows = rows;
    this.cols = cols;
    this.data32S = new Int32Array(data);
    state.liveMatCount += 1;
    state.totalMatsCreated += 1;
  }

  delete() {
    if (this.#deleted) throw new Error("double-delete on a cv.Mat — indicates a real double-free bug");
    this.#deleted = true;
    this.#state.liveMatCount -= 1;
  }
}

class FakeMatVector implements CvMatVector {
  #state: MockCvState;
  #contourPointArrays: number[][];

  constructor(state: MockCvState, contourPointArrays: number[][]) {
    this.#state = state;
    this.#contourPointArrays = contourPointArrays;
    state.liveMatCount += 1;
    state.totalMatsCreated += 1;
  }

  size() {
    return this.#contourPointArrays.length;
  }

  get(i: number): CvMat {
    // Mirrors real opencv.js: every .get() call returns a *new* bound Mat
    // that the caller must delete separately from the vector itself.
    const flat = this.#contourPointArrays[i];
    return new FakeMat(this.#state, flat.length / 2, 1, flat);
  }

  delete() {
    this.#state.liveMatCount -= 1;
  }
}

/**
 * Builds a fake `Cv` whose contour pipeline reports `contourPointArrays` as
 * the raw contours "found" by findContours (each a flat [x0,y0,x1,y1,...]
 * array — 4 points for a quad, any other count to exercise rejection).
 * `isConvex` lets a test simulate a non-convex quad being filtered out.
 */
export function createMockCv(state: MockCvState, contourPointArrays: number[][] = [], isConvex: (flatPoints: number[]) => boolean = () => true): Cv {
  return {
    Mat: class extends FakeMat {
      constructor() {
        super(state);
      }
    } as unknown as Cv["Mat"],
    MatVector: class extends FakeMatVector {
      constructor() {
        super(state, contourPointArrays);
      }
    } as unknown as Cv["MatVector"],
    Size: class {
      constructor(
        public width: number,
        public height: number,
      ) {}
    } as unknown as Cv["Size"],
    Scalar: class {
      constructor(...values: number[]) {
        Object.assign(this, { values });
      }
    } as unknown as Cv["Scalar"],
    imread: () => new FakeMat(state),
    imshow: () => {},
    cvtColor: () => {},
    GaussianBlur: () => {},
    Canny: () => {},
    findContours: () => {},
    approxPolyDP: (curve, approxCurve) => {
      const source = curve as unknown as FakeMat;
      const target = approxCurve as unknown as FakeMat;
      target.rows = source.rows;
      target.cols = source.cols;
      target.data32S = source.data32S;
    },
    arcLength: () => 100,
    isContourConvex: (contour) => isConvex(Array.from((contour as unknown as FakeMat).data32S)),
    contourArea: () => 0,
    getPerspectiveTransform: () => new FakeMat(state),
    warpPerspective: () => {},
    matFromArray: (rows, cols, _type, array) => new FakeMat(state, rows, cols, array),
    COLOR_RGBA2GRAY: 1,
    RETR_LIST: 1,
    CHAIN_APPROX_SIMPLE: 1,
    INTER_LINEAR: 1,
    BORDER_CONSTANT: 1,
    CV_32FC2: 1,
  };
}
