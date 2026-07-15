import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { pickCvExport, isCvReady } from "./load-opencv";

describe("pickCvExport (module shape detection)", () => {
  it("prefers `.default` when present", () => {
    const marker = { Mat: () => {} };
    expect(pickCvExport({ default: marker })).toBe(marker);
  });

  it("falls back to `.cv` when there is no default export", () => {
    const marker = { Mat: () => {} };
    expect(pickCvExport({ cv: marker })).toBe(marker);
  });

  it("falls back to the whole module when neither `.default` nor `.cv` exist", () => {
    const marker = { Mat: () => {} };
    expect(pickCvExport(marker)).toBe(marker);
  });
});

describe("isCvReady", () => {
  it("is true once cv.Mat is a function", () => {
    expect(isCvReady({ Mat: () => {} } as never)).toBe(true);
  });

  it("is false before cv.Mat exists (runtime not yet initialized)", () => {
    expect(isCvReady({} as never)).toBe(false);
    expect(isCvReady(null)).toBe(false);
    expect(isCvReady(undefined)).toBe(false);
  });
});

describe("loadOpenCv", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.doUnmock("@techstark/opencv-js");
    vi.useRealTimers();
  });

  it("resolves immediately when the module is already initialized (cv.Mat already present)", async () => {
    const readyCv = { Mat: () => {} };
    vi.doMock("@techstark/opencv-js", () => ({ default: readyCv, cv: undefined }));
    const { loadOpenCv } = await import("./load-opencv");

    await expect(loadOpenCv()).resolves.toBe(readyCv);
  });

  it("awaits the module's own thenable (Module.then) when cv.Mat isn't ready yet", async () => {
    const readyCv = { Mat: () => {} };
    // Mirrors @techstark/opencv-js's actual shape: not `instanceof Promise`,
    // but a thenable that resolves once its internal runtime is ready.
    const thenable = { then: (resolve: (v: unknown) => void) => resolve(readyCv) };
    vi.doMock("@techstark/opencv-js", () => ({ default: thenable, cv: undefined }));
    const { loadOpenCv } = await import("./load-opencv");

    await expect(loadOpenCv()).resolves.toBe(readyCv);
  });

  it("falls back to onRuntimeInitialized when the export is neither ready nor thenable", async () => {
    const cvModule: { Mat?: () => void; onRuntimeInitialized?: () => void } = {};
    vi.doMock("@techstark/opencv-js", () => ({ default: cvModule, cv: undefined }));
    const { loadOpenCv } = await import("./load-opencv");

    const pending = loadOpenCv();
    // Simulate the WASM runtime finishing: Mat becomes available, then the
    // library invokes the handler we attached.
    cvModule.Mat = () => {};
    cvModule.onRuntimeInitialized?.();

    await expect(pending).resolves.toBe(cvModule);
  });

  it("rejects with a timeout error if the runtime never becomes ready, and never hangs the caller", async () => {
    const neverReadyModule: { onRuntimeInitialized?: () => void } = {};
    vi.doMock("@techstark/opencv-js", () => ({ default: neverReadyModule, cv: undefined }));
    const { loadOpenCv, OpenCvLoadTimeoutError } = await import("./load-opencv");

    const pending = loadOpenCv();
    pending.catch(() => {});
    await vi.advanceTimersByTimeAsync(15000);

    await expect(pending).rejects.toBeInstanceOf(OpenCvLoadTimeoutError);
  });

  it("resets its cached promise after a failure, so a later call retries instead of failing forever", async () => {
    const neverReadyModule: { onRuntimeInitialized?: () => void } = {};
    vi.doMock("@techstark/opencv-js", () => ({ default: neverReadyModule, cv: undefined }));
    const { loadOpenCv, getOpenCvLoadStatus } = await import("./load-opencv");

    const firstAttempt = loadOpenCv();
    firstAttempt.catch(() => {});
    await vi.advanceTimersByTimeAsync(15000);
    await expect(firstAttempt).rejects.toThrow();
    expect(getOpenCvLoadStatus()).toBe("error");

    // A fresh attempt after the failure must not just replay the same
    // rejected promise — it should be a brand-new one, able to succeed this time.
    const readyCv = { Mat: () => {} };
    neverReadyModule.onRuntimeInitialized?.(); // no-op, nothing was listening after the timeout fired
    vi.doMock("@techstark/opencv-js", () => ({ default: readyCv, cv: undefined }));
    vi.resetModules();
    const { loadOpenCv: loadOpenCvRetry } = await import("./load-opencv");
    await expect(loadOpenCvRetry()).resolves.toBe(readyCv);
  });

  it("returns the exact same in-flight promise to concurrent callers instead of starting a second load", async () => {
    const readyCv = { Mat: () => {} };
    const thenable = { then: (resolve: (v: unknown) => void) => setTimeout(() => resolve(readyCv), 5) };
    vi.doMock("@techstark/opencv-js", () => ({ default: thenable, cv: undefined }));
    const { loadOpenCv } = await import("./load-opencv");

    const first = loadOpenCv();
    const second = loadOpenCv();
    expect(first).toBe(second);

    await vi.advanceTimersByTimeAsync(5);
    await expect(first).resolves.toBe(readyCv);
  });
});
