import { describe, expect, it } from "vitest";
import {
  addQueueItem,
  correctQueueItem,
  recognizedItems,
  removeQueueItem,
  totalRecognizedQuantity,
  updateQueueItemQuantity,
  type QueueItem,
} from "./queue-reducer";

function makeItem(overrides: Partial<QueueItem> = {}): QueueItem {
  return {
    id: "1",
    status: "recognized",
    card: { id: "card-1", name: "Dark Magician", nameFr: null, type: "Monster", imageUrlSmall: null, prints: [] },
    candidates: [],
    rawName: "Dark Magician",
    quantity: 1,
    thumbnailDataUrl: "data:image/jpeg;base64,",
    ...overrides,
  };
}

describe("addQueueItem", () => {
  it("appends without mutating the original array", () => {
    const queue: QueueItem[] = [];
    const item = makeItem();
    const next = addQueueItem(queue, item);
    expect(queue).toHaveLength(0);
    expect(next).toEqual([item]);
  });
});

describe("removeQueueItem", () => {
  it("removes only the matching id", () => {
    const a = makeItem({ id: "a" });
    const b = makeItem({ id: "b" });
    const next = removeQueueItem([a, b], "a");
    expect(next).toEqual([b]);
  });

  it("is a no-op when the id isn't found", () => {
    const a = makeItem({ id: "a" });
    expect(removeQueueItem([a], "missing")).toEqual([a]);
  });
});

describe("updateQueueItemQuantity", () => {
  it("updates the quantity of the matching item only", () => {
    const a = makeItem({ id: "a", quantity: 1 });
    const b = makeItem({ id: "b", quantity: 1 });
    const next = updateQueueItemQuantity([a, b], "a", 5);
    expect(next.find((i) => i.id === "a")?.quantity).toBe(5);
    expect(next.find((i) => i.id === "b")?.quantity).toBe(1);
  });

  it("clamps below 1 up to 1", () => {
    const a = makeItem({ quantity: 1 });
    expect(updateQueueItemQuantity([a], "1", 0)[0].quantity).toBe(1);
    expect(updateQueueItemQuantity([a], "1", -5)[0].quantity).toBe(1);
  });

  it("clamps above 999 down to 999", () => {
    const a = makeItem({ quantity: 1 });
    expect(updateQueueItemQuantity([a], "1", 5000)[0].quantity).toBe(999);
  });
});

describe("correctQueueItem", () => {
  it("marks an ambiguous/failed item as recognized with the chosen card", () => {
    const item = makeItem({ id: "1", status: "ambiguous", card: null, candidates: [{ card: makeItem().card!, score: 40 }] });
    const chosen = { id: "card-2", name: "Kuriboh", nameFr: null, type: "Monster", imageUrlSmall: null, prints: [] };
    const next = correctQueueItem([item], "1", chosen);
    expect(next[0].status).toBe("recognized");
    expect(next[0].card).toEqual(chosen);
    expect(next[0].candidates).toEqual([]);
  });

  it("leaves every other queued card untouched — correcting one item never drops or alters the rest of the scan session", () => {
    const alreadyRecognized = makeItem({ id: "a", status: "recognized", quantity: 3 });
    const stillFailed = makeItem({ id: "b", status: "failed", card: null });
    const beingCorrected = makeItem({ id: "c", status: "ambiguous", card: null, candidates: [{ card: makeItem().card!, score: 40 }] });
    const chosen = { id: "card-2", name: "Kuriboh", nameFr: null, type: "Monster", imageUrlSmall: null, prints: [] };

    const next = correctQueueItem([alreadyRecognized, stillFailed, beingCorrected], "c", chosen);

    expect(next).toHaveLength(3);
    expect(next[0]).toEqual(alreadyRecognized);
    expect(next[1]).toEqual(stillFailed);
    expect(next[2].card).toEqual(chosen);
    expect(next[2].status).toBe("recognized");
  });
});

describe("recognizedItems / totalRecognizedQuantity", () => {
  it("only counts items that are recognized and have a resolved card", () => {
    const ok = makeItem({ id: "ok", status: "recognized", quantity: 2 });
    const ambiguous = makeItem({ id: "amb", status: "ambiguous", card: null, quantity: 3 });
    const failed = makeItem({ id: "fail", status: "failed", card: null, quantity: 1 });
    const queue = [ok, ambiguous, failed];

    expect(recognizedItems(queue)).toEqual([ok]);
    expect(totalRecognizedQuantity(queue)).toBe(2);
  });

  it("sums quantities across multiple recognized items", () => {
    const a = makeItem({ id: "a", quantity: 2 });
    const b = makeItem({ id: "b", quantity: 3 });
    expect(totalRecognizedQuantity([a, b])).toBe(5);
  });
});
