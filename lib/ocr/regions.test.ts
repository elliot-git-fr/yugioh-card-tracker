import { describe, expect, it } from "vitest";
import { CODE_REGION_VARIANTS } from "./regions";

describe("CODE_REGION_VARIANTS", () => {
  it("tries bottom-left zones before the bottom-right fallback (real print codes sit bottom-left on EN/FR cards)", () => {
    expect(CODE_REGION_VARIANTS.map((r) => r.name)).toEqual(["bottomLeftWide", "bottomLeftTight", "bottomCenter", "bottomRightFallback"]);
  });

  it("keeps bottom-right as the last zone tried", () => {
    expect(CODE_REGION_VARIANTS.at(-1)?.name).toBe("bottomRightFallback");
  });

  it("every zone name is unique (used as the debug label)", () => {
    const names = CODE_REGION_VARIANTS.map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
  });
});
