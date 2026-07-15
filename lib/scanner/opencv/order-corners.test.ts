import { describe, expect, it } from "vitest";
import { orderCorners } from "./order-corners";
import type { Point } from "./types";

function rotate(point: Point, center: Point, degrees: number): Point {
  const rad = (degrees * Math.PI) / 180;
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: center.y + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

function shuffle<T>(arr: T[]): T[] {
  return [arr[2], arr[0], arr[3], arr[1]];
}

describe("orderCorners", () => {
  it("orders an axis-aligned rectangle given in scrambled order", () => {
    const tl = { x: 0, y: 0 };
    const tr = { x: 100, y: 0 };
    const br = { x: 100, y: 150 };
    const bl = { x: 0, y: 150 };

    expect(orderCorners(shuffle([tl, tr, br, bl]))).toEqual([tl, tr, br, bl]);
  });

  it("handles a card rotated by a small angle (5°), as a hand-held photo would produce", () => {
    const center = { x: 50, y: 75 };
    const corners = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 150 },
      { x: 0, y: 150 },
    ].map((p) => rotate(p, center, 5));
    const [tl, tr, br, bl] = corners;

    expect(orderCorners(shuffle(corners))).toEqual([tl, tr, br, bl]);
  });

  it("handles a card rotated by a moderate angle (20°)", () => {
    const center = { x: 50, y: 75 };
    const corners = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 150 },
      { x: 0, y: 150 },
    ].map((p) => rotate(p, center, 20));
    const [tl, tr, br, bl] = corners;

    expect(orderCorners(shuffle(corners))).toEqual([tl, tr, br, bl]);
  });

  it("handles a card rotated the other way (-15°)", () => {
    const center = { x: 50, y: 75 };
    const corners = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 150 },
      { x: 0, y: 150 },
    ].map((p) => rotate(p, center, -15));
    const [tl, tr, br, bl] = corners;

    expect(orderCorners(shuffle(corners))).toEqual([tl, tr, br, bl]);
  });

  it("throws for anything other than exactly 4 points", () => {
    expect(() => orderCorners([{ x: 0, y: 0 }])).toThrow();
    expect(() =>
      orderCorners([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
        { x: 2, y: 2 },
      ]),
    ).toThrow();
  });
});
