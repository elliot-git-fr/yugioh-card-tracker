import { describe, expect, it } from "vitest";
import { DEFAULT_THRESHOLDS, ScanGate, type FrameSample } from "./scan-gate";

const GOOD: Omit<FrameSample, "timestamp"> = {
  brightness: 150,
  sharpness: 20,
  centerContrast: 40,
  diffFromPrevious: 1,
};

const EMPTY: Omit<FrameSample, "timestamp"> = {
  brightness: 150,
  sharpness: 2,
  centerContrast: 1,
  diffFromPrevious: 0,
};

function sample(t: number, overrides: Partial<FrameSample> = {}): FrameSample {
  return { timestamp: t, ...GOOD, ...overrides };
}

describe("ScanGate", () => {
  it("does not capture on the first stable frame — stability must hold for stableDurationMs", () => {
    const gate = new ScanGate();
    const decision = gate.evaluate(sample(0));
    expect(decision.shouldCapture).toBe(false);
    expect(decision.phase).toBe("detecting-stability");
  });

  it("captures once a card has been stable, sharp and well-lit for stableDurationMs", () => {
    const gate = new ScanGate();
    gate.evaluate(sample(0));
    gate.evaluate(sample(300));
    const decision = gate.evaluate(sample(701));
    expect(decision.shouldCapture).toBe(true);
    expect(decision.phase).toBe("capturing");
  });

  it("reports camera-ready and no capture when the frame is empty (no card present)", () => {
    const gate = new ScanGate();
    const decision = gate.evaluate({ timestamp: 0, ...EMPTY });
    expect(decision.present).toBe(false);
    expect(decision.shouldCapture).toBe(false);
    expect(decision.phase).toBe("camera-ready");
  });

  it("resets the stability timer if the frame becomes blurry mid-way", () => {
    const gate = new ScanGate();
    gate.evaluate(sample(0));
    gate.evaluate(sample(300, { sharpness: 1 })); // blur interrupts stability
    const decision = gate.evaluate(sample(750));
    expect(decision.shouldCapture).toBe(false);
  });

  it("rejects too-dark and too-bright frames", () => {
    const gate = new ScanGate();
    gate.evaluate(sample(0, { brightness: 5 }));
    const stillDark = gate.evaluate(sample(800, { brightness: 5 }));
    expect(stillDark.shouldCapture).toBe(false);

    const gate2 = new ScanGate();
    gate2.evaluate(sample(0, { brightness: 250 }));
    const stillBright = gate2.evaluate(sample(800, { brightness: 250 }));
    expect(stillBright.shouldCapture).toBe(false);
  });

  it("does not re-trigger while the same card remains in frame after a scan (anti-double-scan)", () => {
    const gate = new ScanGate();
    gate.evaluate(sample(0));
    gate.evaluate(sample(701)); // triggers capture
    gate.notifyScanStarted(701);

    const stillThere = gate.evaluate(sample(1000));
    expect(stillThere.shouldCapture).toBe(false);
    expect(stillThere.phase).toBe("queued");

    const stillThereLater = gate.evaluate(sample(5000));
    expect(stillThereLater.shouldCapture).toBe(false);
  });

  it("allows a new capture once the card has been removed from the frame and the cooldown has elapsed", () => {
    const gate = new ScanGate();
    gate.evaluate(sample(0));
    gate.evaluate(sample(701));
    gate.notifyScanStarted(701); // cooldownAfterScanMs (1500ms) counts from here

    // card removed
    gate.evaluate({ timestamp: 1000, ...EMPTY });
    // a new card placed back, stable well past both the stability duration and the cooldown
    gate.evaluate(sample(2300));
    const decision = gate.evaluate(sample(3050));
    expect(decision.shouldCapture).toBe(true);
  });

  it("allows an immediate retry after cancelPendingScan, without waiting for removal or cooldown", () => {
    const gate = new ScanGate();
    gate.evaluate(sample(0));
    gate.evaluate(sample(701));
    gate.notifyScanStarted(701);
    gate.cancelPendingScan();

    // Same card still sitting in frame, no removal observed — but since the
    // pending scan was cancelled (not completed), a fresh stability window
    // starting right after should be allowed to trigger again.
    gate.evaluate(sample(750));
    const decision = gate.evaluate(sample(1500));
    expect(decision.shouldCapture).toBe(true);
  });

  it("keeps the gate queued (no re-trigger) while presence never drops, even well past the stability duration", () => {
    const gate = new ScanGate(DEFAULT_THRESHOLDS);
    gate.evaluate(sample(0));
    gate.evaluate(sample(701));
    gate.notifyScanStarted(701);
    // No empty frame ever observed — same card is assumed to still be sitting in the frame.
    const stillWaiting = gate.evaluate(sample(5000));
    expect(stillWaiting.shouldCapture).toBe(false);
    expect(stillWaiting.phase).toBe("queued");
  });
});
