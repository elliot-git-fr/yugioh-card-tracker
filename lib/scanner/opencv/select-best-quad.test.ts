import { describe, expect, it } from "vitest";
import { scoreQuad, selectBestQuad } from "./select-best-quad";

const IMAGE_SIZE = 500;

function cardQuad(x: number, y: number, width: number, height: number) {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
}

describe("scoreQuad", () => {
  it("scores a centered, card-ratio quad near 1", () => {
    const width = 300;
    const height = width / (59 / 86);
    const quad = cardQuad((IMAGE_SIZE - width) / 2, (IMAGE_SIZE - height) / 2, width, height);
    const result = scoreQuad(quad, IMAGE_SIZE, IMAGE_SIZE);
    expect(result.score).toBeGreaterThan(0.85);
  });

  it("scores a square (wrong ratio) lower than a card-ratio quad of similar size", () => {
    const cardWidth = 300;
    const cardHeight = cardWidth / (59 / 86);
    const card = scoreQuad(cardQuad((IMAGE_SIZE - cardWidth) / 2, (IMAGE_SIZE - cardHeight) / 2, cardWidth, cardHeight), IMAGE_SIZE, IMAGE_SIZE);
    const square = scoreQuad(cardQuad(100, 100, 300, 300), IMAGE_SIZE, IMAGE_SIZE);
    expect(square.score).toBeLessThan(card.score);
  });
});

describe("selectBestQuad", () => {
  it("picks the best-scoring card-shaped quad among several candidates, not just the largest", () => {
    const cardWidth = 250;
    const cardHeight = cardWidth / (59 / 86);
    const goodCard = cardQuad((IMAGE_SIZE - cardWidth) / 2, (IMAGE_SIZE - cardHeight) / 2, cardWidth, cardHeight);
    // A larger but square (non-card-shaped) blob, e.g. a shadow or play mat corner.
    const biggerSquare = cardQuad(50, 50, 400, 400);

    const best = selectBestQuad([biggerSquare, goodCard], IMAGE_SIZE, IMAGE_SIZE);
    expect(best?.points).toEqual(goodCard);
  });

  it("rejects a contour that's too small to plausibly be the card", () => {
    const tiny = cardQuad(10, 10, 20, 30);
    expect(selectBestQuad([tiny], IMAGE_SIZE, IMAGE_SIZE)).toBeNull();
  });

  it("rejects a contour with an absurd (non-card-like) aspect ratio", () => {
    const sliver = cardQuad(10, 10, 480, 30); // very wide, very thin
    expect(selectBestQuad([sliver], IMAGE_SIZE, IMAGE_SIZE)).toBeNull();
  });

  it("returns null when there are no candidates at all", () => {
    expect(selectBestQuad([], IMAGE_SIZE, IMAGE_SIZE)).toBeNull();
  });

  it("ignores non-quadrilateral candidates (wrong point count)", () => {
    const triangle = [
      { x: 100, y: 100 },
      { x: 400, y: 100 },
      { x: 250, y: 400 },
    ];
    expect(selectBestQuad([triangle], IMAGE_SIZE, IMAGE_SIZE)).toBeNull();
  });
});
