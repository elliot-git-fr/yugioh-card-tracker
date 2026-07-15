import { describe, expect, it } from "vitest";
import { buildConstraintTiers } from "./use-camera";

describe("buildConstraintTiers", () => {
  it("tries 1920x1080 ideal first, then progressively relaxes down to any camera", () => {
    const tiers = buildConstraintTiers("environment");
    expect(tiers).toEqual([
      { video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
      { video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
      { video: { facingMode: "environment" }, audio: false },
      { video: true, audio: false },
    ]);
  });

  it("never uses `exact` on any constraint (would throw instead of falling back)", () => {
    const serialized = JSON.stringify(buildConstraintTiers("user"));
    expect(serialized).not.toContain("exact");
  });

  it("propagates the requested facing mode through every constrained tier", () => {
    const tiers = buildConstraintTiers("user");
    for (const tier of tiers.slice(0, 3)) {
      const video = tier.video as MediaTrackConstraints;
      const facingMode = video.facingMode;
      const facing = typeof facingMode === "object" && facingMode !== null ? (facingMode as { ideal: string }).ideal : facingMode;
      expect(facing).toBe("user");
    }
  });
});
