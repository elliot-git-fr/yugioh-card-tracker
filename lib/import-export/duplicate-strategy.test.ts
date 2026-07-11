import { describe, expect, it } from "vitest";
import { decideDuplicateAction } from "./duplicate-strategy";

describe("decideDuplicateAction", () => {
  it("always inserts when there is no existing entry, regardless of strategy", () => {
    expect(decideDuplicateAction(undefined, "merge")).toBe("insert");
    expect(decideDuplicateAction(undefined, "skip")).toBe("insert");
    expect(decideDuplicateAction(undefined, "replace")).toBe("insert");
  });

  it("merges when a duplicate exists and the strategy is merge", () => {
    expect(decideDuplicateAction("existing-id", "merge")).toBe("merge");
  });

  it("skips when a duplicate exists and the strategy is skip", () => {
    expect(decideDuplicateAction("existing-id", "skip")).toBe("skip");
  });

  it("replaces when a duplicate exists and the strategy is replace", () => {
    expect(decideDuplicateAction("existing-id", "replace")).toBe("replace");
  });
});
