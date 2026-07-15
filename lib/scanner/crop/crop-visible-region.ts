export type CropRegionPx = { left: number; top: number; width: number; height: number };
export type NativeCropRect = { sx: number; sy: number; sWidth: number; sHeight: number };

/**
 * Maps a CSS-pixel region drawn over a `object-cover` video element (e.g. the
 * on-screen framing box) back to the video's native pixel coordinates.
 *
 * `object-cover` scales the video by `max(containerW/videoW, containerH/videoH)`
 * and centers the overflow — this mirrors that exact transform in reverse so
 * the crop lines up with what the user actually sees, regardless of the
 * device's video resolution or the container's aspect ratio.
 */
export function computeVisibleRegionCrop(params: {
  videoWidth: number;
  videoHeight: number;
  containerWidth: number;
  containerHeight: number;
  region: CropRegionPx;
}): NativeCropRect {
  const { videoWidth, videoHeight, containerWidth, containerHeight, region } = params;

  const scale = Math.max(containerWidth / videoWidth, containerHeight / videoHeight);
  const displayedWidth = videoWidth * scale;
  const displayedHeight = videoHeight * scale;
  const offsetX = (displayedWidth - containerWidth) / 2;
  const offsetY = (displayedHeight - containerHeight) / 2;

  const sx = (region.left + offsetX) / scale;
  const sy = (region.top + offsetY) / scale;
  const sWidth = region.width / scale;
  const sHeight = region.height / scale;

  const clampedSx = Math.max(0, Math.min(sx, videoWidth));
  const clampedSy = Math.max(0, Math.min(sy, videoHeight));
  const clampedSWidth = Math.max(0, Math.min(sWidth, videoWidth - clampedSx));
  const clampedSHeight = Math.max(0, Math.min(sHeight, videoHeight - clampedSy));

  return { sx: clampedSx, sy: clampedSy, sWidth: clampedSWidth, sHeight: clampedSHeight };
}

/**
 * Crops the region of `video` that is currently visible under `frameRect`
 * (a `getBoundingClientRect()`-style rect in the same coordinate space as
 * the video element) to a new canvas at the video's native resolution.
 */
export function cropVisibleRegionToCanvas(
  video: HTMLVideoElement,
  frameRect: { left: number; top: number; width: number; height: number },
): HTMLCanvasElement {
  const videoRect = video.getBoundingClientRect();
  const region: CropRegionPx = {
    left: frameRect.left - videoRect.left,
    top: frameRect.top - videoRect.top,
    width: frameRect.width,
    height: frameRect.height,
  };

  const crop = computeVisibleRegionCrop({
    videoWidth: video.videoWidth,
    videoHeight: video.videoHeight,
    containerWidth: videoRect.width,
    containerHeight: videoRect.height,
    region,
  });

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(crop.sWidth));
  canvas.height = Math.max(1, Math.round(crop.sHeight));
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.drawImage(video, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, canvas.width, canvas.height);
  return canvas;
}
