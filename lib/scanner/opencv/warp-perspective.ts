import type { Cv, CvMat, OrderedCorners } from "./types";

/**
 * Applies a perspective transform mapping `orderedCorners` (TL/TR/BR/BL, in
 * `src`'s coordinate space) onto a `targetWidth`x`targetHeight` upright
 * rectangle. Same DOM-free design as find-candidate-quads.ts — only `cv` and
 * Mats, so it's mockable in tests without a browser.
 *
 * Returns the warped Mat, which the caller owns and must delete (it still
 * needs to `cv.imshow` it to a canvas). Every intermediate Mat created here
 * (the two coordinate Mats and the transform matrix) is deleted before
 * returning.
 */
export function warpCardPerspective(cv: Cv, src: CvMat, orderedCorners: OrderedCorners, targetWidth: number, targetHeight: number): CvMat {
  const srcPoints = orderedCorners.flatMap((p) => [p.x, p.y]);
  const dstPoints = [0, 0, targetWidth, 0, targetWidth, targetHeight, 0, targetHeight];

  const srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, srcPoints);
  const dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, dstPoints);
  const dst = new cv.Mat();

  let transform: CvMat | null = null;
  try {
    transform = cv.getPerspectiveTransform(srcTri, dstTri);
    cv.warpPerspective(src, dst, transform, new cv.Size(targetWidth, targetHeight), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar());
    return dst;
  } finally {
    srcTri.delete();
    dstTri.delete();
    transform?.delete();
  }
}
