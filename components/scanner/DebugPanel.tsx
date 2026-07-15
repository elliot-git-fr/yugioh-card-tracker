"use client";

import { Button } from "@/components/ui/button";
import type { ScanDebugEntry } from "@/lib/scanner/debug-types";

/**
 * Dev-only diagnostic panel (Phase 1/14): shows exactly what the last scan
 * captured, cropped, OCR'd (every zone × preprocessing variant) and
 * matched, and why it resolved/failed — intentionally not translated,
 * since it never ships to end users (gated by DEBUG_AVAILABLE =
 * NODE_ENV !== "production" at the call site). No secrets or auth data are
 * ever logged here.
 */
export function DebugPanel({ entry, onClose }: { entry: ScanDebugEntry | null; onClose: () => void }) {
  const debug = entry?.recognition.debug;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto rounded-t-2xl border bg-background p-4 text-foreground shadow-lg">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Scanner debug (dev only)</p>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>

      {!entry ? (
        <p className="mt-2 text-sm text-muted-foreground">No scan analyzed yet.</p>
      ) : (
        <>
          <section className="mt-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Original crop (before OpenCV)</p>
            <DebugImage label="captured card crop" canvas={entry.capturedCanvas} />
          </section>

          {entry.detection?.debug ? (
            <section className="mt-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Card detection — {entry.detection.debug.contourCount} contours, {entry.detection.debug.candidateQuadCount} candidate quads
              </p>
              <div className="flex flex-wrap gap-2">
                <DebugImage label="edges (Canny)" canvas={entry.detection.debug.edgesCanvas} />
                <DebugImage
                  label={`candidates + chosen quad — score ${entry.detection.score !== null ? Math.round(entry.detection.score * 100) / 100 : "—"}`}
                  canvas={entry.detection.debug.quadOverlayCanvas}
                />
              </div>
            </section>
          ) : null}

          <section className="mt-3 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Rectification</p>
            <p className="font-mono text-xs">
              fallback (no reliable quad / warp failed): {entry.rectification?.usedFallback ? "yes" : "no"}
            </p>
            <p className="font-mono text-xs">confidence: {entry.rectification ? Math.round(entry.rectification.confidence * 100) / 100 : "—"}</p>
            {entry.rectifiedCanvas ? (
              <div className="pt-1">
                <DebugImage label="rectified card (fed to Tesseract)" canvas={entry.rectifiedCanvas} />
              </div>
            ) : null}
          </section>

          {debug ? (
            <section className="mt-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Name zone attempts ({debug.nameAttempts.length}) — each zone × preprocessing variant
              </p>
              <div className="flex flex-wrap gap-2">
                {debug.nameAttempts.map((attempt, i) => (
                  <DebugImage key={i} label={`${attempt.label}: ${Math.round(attempt.confidence)}% "${attempt.text}"`} canvas={attempt.canvas} />
                ))}
              </div>
            </section>
          ) : null}

          {debug ? (
            <section className="mt-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Code zone attempts ({debug.codeAttempts.length}) — each zone × preprocessing variant
              </p>
              <div className="flex flex-wrap gap-2">
                {debug.codeAttempts.map((attempt, i) => (
                  <DebugImage key={i} label={`${attempt.label}: ${Math.round(attempt.confidence)}% "${attempt.text}"`} canvas={attempt.canvas} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-3 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">OCR result (best pick)</p>
            <p className="font-mono text-xs">raw name: {entry.recognition.rawName || "—"}</p>
            <p className="font-mono text-xs">normalized: {entry.recognition.normalizedName || "—"}</p>
            <p className="font-mono text-xs">
              set code: {entry.recognition.setCode ?? "—"} ({Math.round(entry.recognition.codeConfidence)}% confidence)
            </p>
            <p className="font-mono text-xs">name confidence: {Math.round(entry.recognition.nameConfidence)}%</p>
          </section>

          <section className="mt-3 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Validated name candidates ({entry.recognition.nameCandidates.length}/3)
            </p>
            {entry.recognition.nameCandidates.map((c, i) => (
              <p key={i} className="truncate font-mono text-[11px]">
                {i + 1}. &quot;{c.text}&quot; ({c.region}, {c.preprocessing}) — {Math.round(c.confidence)}%
              </p>
            ))}
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              Validated code candidates ({entry.recognition.codeCandidates.length}/3)
            </p>
            {entry.recognition.codeCandidates.map((c, i) => (
              <p key={i} className="truncate font-mono text-[11px]">
                {i + 1}. {c.normalizedText} ({c.region}, {c.preprocessing}) — {Math.round(c.confidence)}%
              </p>
            ))}
          </section>

          <section className="mt-3 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Matching</p>
            <p className="text-xs">{entry.resolutionReason}</p>
            <div className="mt-1 space-y-0.5">
              {entry.candidates.map((c) => (
                <p key={c.card.id} className="font-mono text-[11px]">
                  {c.card.id === entry.resolvedCardId ? "✓ " : "· "}
                  {c.card.nameFr || c.card.name} — score {c.score}
                </p>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function DebugImage({ label, canvas }: { label: string; canvas: HTMLCanvasElement }) {
  const src = canvas.toDataURL("image/png");
  return (
    <div className="w-28 space-y-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={label} className="h-20 w-full rounded border bg-black object-contain" />
      <p className="text-center text-[9px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}
