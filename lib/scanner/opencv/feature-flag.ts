/**
 * OpenCV-based card detection/rectification is disabled by default: in
 * practice it added latency and, on some phones, could stall the scan
 * without ever throwing a catchable error (see the /scanner hang
 * investigation). The plain central crop the camera already produces is
 * fed straight to Tesseract instead — simpler and, per real-world testing,
 * no less reliable once matching became appropriately conservative (see
 * lib/scanner/matching/score-candidates.ts).
 *
 * The OpenCV module tree (lib/scanner/opencv/**) is intentionally kept,
 * fully tested, and reachable behind this flag for future experimentation —
 * flip it to `true` locally to opt back in. It is force-disabled in
 * production regardless of this value (see hooks/use-continuous-scanner.ts),
 * and the ~11MB OpenCV.js chunk is only ever fetched if this is `true`
 * *and* a scan actually runs, since the dynamic `import()` lives entirely
 * behind this runtime check.
 */
export const OPENCV_ENABLED = false;
