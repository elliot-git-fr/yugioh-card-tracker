import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { StageTimeoutError, withTimeout } from "./with-timeout";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("withTimeout", () => {
  it("resolves with the underlying value when it settles before the timeout", async () => {
    const result = withTimeout(Promise.resolve("done"), 1000, "test stage");
    await vi.advanceTimersByTimeAsync(0);
    await expect(result).resolves.toBe("done");
  });

  it("rejects with the underlying error when it rejects before the timeout", async () => {
    const result = withTimeout(Promise.reject(new Error("boom")), 1000, "test stage");
    result.catch(() => {}); // avoid an unhandled-rejection warning before the assertion below
    await vi.advanceTimersByTimeAsync(0);
    await expect(result).rejects.toThrow("boom");
  });

  it("rejects with StageTimeoutError once the timeout elapses, even if the promise never settles", async () => {
    const neverSettles = new Promise<never>(() => {});
    const result = withTimeout(neverSettles, 5000, "card detection");
    result.catch(() => {});

    await vi.advanceTimersByTimeAsync(5000);

    await expect(result).rejects.toBeInstanceOf(StageTimeoutError);
    await expect(result).rejects.toThrow(/card detection/);
    await expect(result).rejects.toThrow(/5000/);
  });

  it("does not fire the timeout once the promise has already resolved", async () => {
    const result = withTimeout(Promise.resolve(42), 1000, "test stage");
    await vi.advanceTimersByTimeAsync(0);
    await expect(result).resolves.toBe(42);
    // Advancing well past the timeout afterward must not throw/reject anything new.
    await vi.advanceTimersByTimeAsync(10000);
  });
});
