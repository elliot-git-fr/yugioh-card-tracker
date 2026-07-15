import type { Cv } from "./types";

/**
 * Lazily loads OpenCV.js (`@techstark/opencv-js`, a local npm-bundled build —
 * no CDN of any kind) only when a caller actually needs it, i.e. only on
 * /scanner. The dynamic `import()` below is the code-split boundary: Next.js
 * puts the ~11MB opencv bundle in its own chunk, never in any shared/other
 * page bundle.
 *
 * Root cause of a real production hang this file previously had: the
 * package's `dist/opencv.js` factory does NOT export a real `Promise` (so
 * `cvModule instanceof Promise`, as the package's own README suggests
 * checking, is always false) — inspecting the bundled glue code
 * (node_modules/@techstark/opencv-js/dist/opencv.js) shows it instead
 * assigns a custom `Module.then(func)` method: if the WASM runtime already
 * finished (`calledRun`), it calls `func(Module)` immediately; otherwise it
 * chains onto `Module.onRuntimeInitialized`. That makes the returned module
 * a "thenable" — awaitable with plain `await`/`Promise.resolve()` — but
 * `instanceof Promise` never detects it. `cv.Mat` (and the rest of the
 * embind-generated API) is also only installed once the WASM runtime has
 * actually finished initializing, not before — so checking for its mere
 * existence is a safe (if redundant) fast path, not a premature one.
 */
const LOAD_TIMEOUT_MS = 15000;

export type OpenCvLoadStatus = "idle" | "loading" | "ready" | "error";

export class OpenCvLoadTimeoutError extends Error {
  constructor() {
    super(`OpenCV.js failed to load within ${LOAD_TIMEOUT_MS}ms`);
    this.name = "OpenCvLoadTimeoutError";
  }
}

let status: OpenCvLoadStatus = "idle";
let cvPromise: Promise<Cv> | null = null;

export function getOpenCvLoadStatus(): OpenCvLoadStatus {
  return status;
}

type MaybeCv = (Partial<Cv> & { then?: unknown; onRuntimeInitialized?: () => void }) | null | undefined;

/** The package has been seen exporting the runtime under different keys depending on bundler interop — never assume `.default` blindly. */
export function pickCvExport(imported: unknown): MaybeCv {
  const mod = imported as Record<string, unknown>;
  return (mod?.default ?? mod?.cv ?? mod) as MaybeCv;
}

export function isCvReady(cv: MaybeCv): cv is Cv {
  return typeof cv?.Mat === "function";
}

function isThenable(value: unknown): value is PromiseLike<Cv> {
  return typeof (value as { then?: unknown } | null | undefined)?.then === "function";
}

async function actuallyLoad(): Promise<Cv> {
  console.info("[opencv] import-start");
  const imported = await import("@techstark/opencv-js");
  const picked = pickCvExport(imported);
  console.info("[opencv] import-resolved", {
    hasDefault: Boolean((imported as { default?: unknown }).default),
    hasCv: Boolean((imported as { cv?: unknown }).cv),
  });

  if (isCvReady(picked)) {
    console.info("[opencv] runtime-ready", { hasMat: true, path: "already-initialized" });
    return picked;
  }

  console.info("[opencv] runtime-wait");

  // The module's own `.then` (see file header) already correctly handles
  // "already finished" vs "wait for onRuntimeInitialized" — piggyback on it
  // rather than reimplementing that race ourselves.
  if (isThenable(picked)) {
    const cv = await picked;
    console.info("[opencv] runtime-ready", { hasMat: isCvReady(cv), path: "thenable" });
    if (!isCvReady(cv)) throw new Error("OpenCV.js initialized without cv.Mat");
    return cv;
  }

  // Last-resort manual fallback if a future version exposes neither a real
  // Promise nor a thenable — never clobber a handler something else set.
  return new Promise<Cv>((resolve, reject) => {
    if (!picked) {
      reject(new Error("OpenCV.js module resolved to a nullish export"));
      return;
    }
    const previousHandler = picked.onRuntimeInitialized;
    picked.onRuntimeInitialized = () => {
      previousHandler?.();
      if (!isCvReady(picked)) {
        reject(new Error("OpenCV.js initialized without cv.Mat"));
        return;
      }
      console.info("[opencv] runtime-ready", { hasMat: true, path: "onRuntimeInitialized" });
      resolve(picked);
    };
  });
}

function withLoadTimeout(promise: Promise<Cv>): Promise<Cv> {
  return new Promise<Cv>((resolve, reject) => {
    const timeoutId = setTimeout(() => reject(new OpenCvLoadTimeoutError()), LOAD_TIMEOUT_MS);
    promise.then(
      (cv) => {
        clearTimeout(timeoutId);
        resolve(cv);
      },
      (err) => {
        clearTimeout(timeoutId);
        reject(err);
      },
    );
  });
}

/**
 * Returns the singleton OpenCV.js instance, loading it on first call and
 * reusing it for the rest of the tab's lifetime.
 *
 * - Already ready → returns immediately (no new promise).
 * - Load in progress → returns the same in-flight promise (no duplicate
 *   `import()`/duplicate WASM instantiation from concurrent callers).
 * - On failure (including the 15s timeout) → `cvPromise` is reset to `null`
 *   so a later call can retry, and rejects with an explicit error. Callers
 *   (detect-card-quad.ts, rectify-card.ts, and — belt-and-suspenders — the
 *   scanner hook's own per-stage timeout) must treat this as recoverable and
 *   fall back to the plain central-crop path; this function itself never
 *   blocks the caller past LOAD_TIMEOUT_MS.
 */
export function loadOpenCv(): Promise<Cv> {
  if (cvPromise) return cvPromise;

  status = "loading";
  const startedAt = performance.now();
  cvPromise = withLoadTimeout(actuallyLoad())
    .then((cv) => {
      status = "ready";
      console.info("[opencv] opencv-loaded", { loadTimeMs: Math.round(performance.now() - startedAt) });
      return cv;
    })
    .catch((err) => {
      status = "error";
      cvPromise = null;
      console.error("[opencv] failed", { name: err?.name, message: err?.message, stage: "load" });
      throw err;
    });

  return cvPromise;
}
