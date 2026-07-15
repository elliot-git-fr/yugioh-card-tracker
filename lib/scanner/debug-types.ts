import type { CardRecognition } from "@/lib/ocr";
import type { ScannedCatalogCard } from "@/lib/actions/scanner";
import type { ScoredCandidate } from "@/lib/scanner/matching/score-candidates";
import type { CardDetectionResult, RectifiedCardResult } from "@/lib/scanner/opencv/types";

/** One scan's full diagnostic trail — dev-only, shown in the debug panel (Phase 1, extended Phase 8 with the OpenCV detection/rectification stage). */
export type ScanDebugEntry = {
  timestamp: number;
  capturedCanvas: HTMLCanvasElement;
  detection: CardDetectionResult | null;
  rectification: RectifiedCardResult | null;
  rectifiedCanvas: HTMLCanvasElement | null;
  recognition: CardRecognition;
  candidates: ScoredCandidate<ScannedCatalogCard>[];
  resolvedCardId: string | null;
  ambiguous: boolean;
  resolutionReason: string;
};
