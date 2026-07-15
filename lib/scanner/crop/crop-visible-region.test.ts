import { describe, expect, it } from "vitest";
import { computeVisibleRegionCrop } from "./crop-visible-region";

describe("computeVisibleRegionCrop", () => {
  it("maps a centered region 1:1 when video and container share the same aspect ratio", () => {
    const crop = computeVisibleRegionCrop({
      videoWidth: 1280,
      videoHeight: 720,
      containerWidth: 1280,
      containerHeight: 720,
      region: { left: 100, top: 50, width: 200, height: 150 },
    });
    expect(crop).toEqual({ sx: 100, sy: 50, sWidth: 200, sHeight: 150 });
  });

  it("accounts for horizontal cropping when the video is wider than the portrait container (object-cover)", () => {
    // A 16:9 video (1280x720) shown in a 9:16 portrait container: object-cover
    // scales the video up until it fills the container's height, cropping the sides.
    const containerWidth = 405;
    const containerHeight = 720;
    const videoWidth = 1280;
    const videoHeight = 720;
    const scale = containerHeight / videoHeight; // height-constrained
    const displayedWidth = videoWidth * scale;
    const offsetX = (displayedWidth - containerWidth) / 2;

    // A region flush with the container's left edge should start left of
    // native x=0 once we undo the horizontal crop, i.e. offsetX / scale.
    const crop = computeVisibleRegionCrop({
      videoWidth,
      videoHeight,
      containerWidth,
      containerHeight,
      region: { left: 0, top: 0, width: containerWidth, height: containerHeight },
    });

    expect(crop.sx).toBeCloseTo(offsetX / scale, 5);
    expect(crop.sy).toBeCloseTo(0, 5);
    expect(crop.sWidth).toBeCloseTo(containerWidth / scale, 5);
    expect(crop.sHeight).toBeCloseTo(videoHeight, 5);
  });

  it("accounts for vertical cropping when the video is taller than the landscape container (object-cover)", () => {
    // A 9:16 portrait video shown in a 16:9 landscape container: object-cover
    // scales the video up until it fills the container's width, cropping top/bottom.
    const containerWidth = 1280;
    const containerHeight = 720;
    const videoWidth = 720;
    const videoHeight = 1280;
    const scale = containerWidth / videoWidth; // width-constrained
    const displayedHeight = videoHeight * scale;
    const offsetY = (displayedHeight - containerHeight) / 2;

    const crop = computeVisibleRegionCrop({
      videoWidth,
      videoHeight,
      containerWidth,
      containerHeight,
      region: { left: 0, top: 0, width: containerWidth, height: containerHeight },
    });

    expect(crop.sx).toBeCloseTo(0, 5);
    expect(crop.sy).toBeCloseTo(offsetY / scale, 5);
    expect(crop.sWidth).toBeCloseTo(videoWidth, 5);
    expect(crop.sHeight).toBeCloseTo(containerHeight / scale, 5);
  });

  it("computes a card-shaped centered region inside a portrait phone viewport", () => {
    // Realistic iPhone-ish case: 1920x1080 landscape camera stream (common
    // even when the physical device is held in portrait), shown full-bleed
    // in a 390x844 portrait viewport, with a centered 280x408 framing box.
    const videoWidth = 1920;
    const videoHeight = 1080;
    const containerWidth = 390;
    const containerHeight = 844;
    const boxWidth = 280;
    const boxHeight = 408;
    const region: import("./crop-visible-region").CropRegionPx = {
      left: (containerWidth - boxWidth) / 2,
      top: (containerHeight - boxHeight) / 2,
      width: boxWidth,
      height: boxHeight,
    };

    const crop = computeVisibleRegionCrop({ videoWidth, videoHeight, containerWidth, containerHeight, region });

    expect(crop.sWidth).toBeGreaterThan(0);
    expect(crop.sHeight).toBeGreaterThan(0);
    expect(crop.sx).toBeGreaterThanOrEqual(0);
    expect(crop.sy).toBeGreaterThanOrEqual(0);
    expect(crop.sx + crop.sWidth).toBeLessThanOrEqual(videoWidth + 1e-6);
    expect(crop.sy + crop.sHeight).toBeLessThanOrEqual(videoHeight + 1e-6);
  });

  it("clamps the crop to the video bounds when the region overflows", () => {
    const crop = computeVisibleRegionCrop({
      videoWidth: 640,
      videoHeight: 480,
      containerWidth: 640,
      containerHeight: 480,
      region: { left: -50, top: -20, width: 700, height: 520 },
    });
    expect(crop.sx).toBe(0);
    expect(crop.sy).toBe(0);
    expect(crop.sWidth).toBeLessThanOrEqual(640);
    expect(crop.sHeight).toBeLessThanOrEqual(480);
  });
});
