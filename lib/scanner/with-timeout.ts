/**
 * Races `promise` against a timer so a caller can never be blocked past
 * `timeoutMs`, no matter what the awaited promise itself is doing (even a
 * promise that never settles). This is the outer safety net for the OpenCV
 * detection/rectification stage: `loadOpenCv()` already has its own 15s
 * timeout, but a per-stage timeout here guarantees the scanner's
 * try/catch/finally can always proceed even if something inside that stage
 * (a synchronous native WASM call, a browser-specific quirk, anything)
 * doesn't respect that inner timeout.
 */
export class StageTimeoutError extends Error {
  constructor(public readonly label: string, public readonly timeoutMs: number) {
    super(`"${label}" timed out after ${timeoutMs}ms`);
    this.name = "StageTimeoutError";
  }
}

export function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeoutId = setTimeout(() => reject(new StageTimeoutError(label, timeoutMs)), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timeoutId);
        resolve(value);
      },
      (err) => {
        clearTimeout(timeoutId);
        reject(err);
      },
    );
  });
}
