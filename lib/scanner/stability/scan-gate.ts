export type ScannerPhase =
  | "idle"
  | "camera-ready"
  | "detecting-stability"
  | "capturing"
  | "analyzing"
  | "matched"
  | "queued"
  | "error";

export type FrameSample = {
  timestamp: number;
  brightness: number;
  sharpness: number;
  centerContrast: number;
  diffFromPrevious: number;
};

export type StabilityThresholds = {
  minBrightness: number;
  maxBrightness: number;
  minSharpness: number;
  /** Center-vs-background luma gap above which we consider a card present in the frame. */
  minCenterContrast: number;
  /** Frame-to-frame luma diff below which the preview is considered "not moving". */
  maxDiffForStable: number;
  stableDurationMs: number;
  cooldownAfterScanMs: number;
};

export const DEFAULT_THRESHOLDS: StabilityThresholds = {
  minBrightness: 35,
  maxBrightness: 235,
  minSharpness: 8,
  minCenterContrast: 12,
  maxDiffForStable: 6,
  stableDurationMs: 700,
  cooldownAfterScanMs: 1500,
};

export function isCardPresent(sample: FrameSample, thresholds: StabilityThresholds): boolean {
  return sample.centerContrast >= thresholds.minCenterContrast;
}

export function isSharpEnough(sample: FrameSample, thresholds: StabilityThresholds): boolean {
  return sample.sharpness >= thresholds.minSharpness;
}

export function isBrightnessAcceptable(sample: FrameSample, thresholds: StabilityThresholds): boolean {
  return sample.brightness >= thresholds.minBrightness && sample.brightness <= thresholds.maxBrightness;
}

export function isFrameStable(sample: FrameSample, thresholds: StabilityThresholds): boolean {
  return sample.diffFromPrevious <= thresholds.maxDiffForStable;
}

export type GateDecision = { present: boolean; shouldCapture: boolean; phase: ScannerPhase; stableForMs: number };

/**
 * Stateful gate deciding when a stream of preview-frame samples should
 * trigger an automatic capture. Presence, sharpness, brightness and
 * stability must all hold for `stableDurationMs` in a row, and the card
 * must have left the frame (or `cooldownAfterScanMs` must pass) before the
 * same physical card can trigger another capture — otherwise it gets
 * queued repeatedly every tick while it just sits there.
 */
export class ScanGate {
  #thresholds: StabilityThresholds;
  #stableSince: number | null = null;
  #lastScanAt: number | null = null;
  #awaitingRemoval = false;

  constructor(thresholds: StabilityThresholds = DEFAULT_THRESHOLDS) {
    this.#thresholds = thresholds;
  }

  /** Call once a triggered capture actually starts, so the gate stops re-triggering until the card is pulled away. */
  notifyScanStarted(now: number) {
    this.#lastScanAt = now;
    this.#awaitingRemoval = true;
    this.#stableSince = null;
  }

  /** Call if a scan is skipped/cancelled without a capture — clears the stability timer so it re-measures from scratch. */
  reset() {
    this.#stableSince = null;
  }

  /** Call when a triggered scan is cancelled or fails before producing any result — unlike a completed scan, this shouldn't make the user wait for removal/cooldown to try again. */
  cancelPendingScan() {
    this.#awaitingRemoval = false;
    this.#lastScanAt = null;
    this.#stableSince = null;
  }

  evaluate(sample: FrameSample): GateDecision {
    const t = this.#thresholds;
    const present = isCardPresent(sample, t);

    if (!present) {
      this.#stableSince = null;
      this.#awaitingRemoval = false;
      return { present: false, shouldCapture: false, phase: "camera-ready", stableForMs: 0 };
    }

    if (this.#awaitingRemoval) {
      return { present: true, shouldCapture: false, phase: "queued", stableForMs: 0 };
    }

    const ok = isSharpEnough(sample, t) && isBrightnessAcceptable(sample, t) && isFrameStable(sample, t);
    if (!ok) {
      this.#stableSince = null;
      return { present: true, shouldCapture: false, phase: "detecting-stability", stableForMs: 0 };
    }

    if (this.#stableSince === null) this.#stableSince = sample.timestamp;
    const stableForMs = sample.timestamp - this.#stableSince;
    const cooldownElapsed = this.#lastScanAt === null || sample.timestamp - this.#lastScanAt >= t.cooldownAfterScanMs;

    if (stableForMs >= t.stableDurationMs && cooldownElapsed) {
      return { present: true, shouldCapture: true, phase: "capturing", stableForMs };
    }
    return { present: true, shouldCapture: false, phase: "detecting-stability", stableForMs };
  }
}
