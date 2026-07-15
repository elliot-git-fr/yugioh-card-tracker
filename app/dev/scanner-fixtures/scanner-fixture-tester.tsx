"use client";

import { useState } from "react";
import { recognizeCard } from "@/lib/ocr";
import { matchScannedCardAction } from "@/lib/actions/scanner";
import { detectCardQuad } from "@/lib/scanner/opencv/detect-card-quad";
import { rectifyCard } from "@/lib/scanner/opencv/rectify-card";
import { blobToCanvas } from "@/lib/scanner/opencv/canvas-utils";

type ReportRow = {
  fileName: string;
  quadFound: boolean;
  quadScore: number | null;
  usedFallback: boolean;
  ocrName: string;
  ocrCode: string;
  matchedCard: string;
  score: number | null;
  status: "recognized" | "ambiguous" | "unrecognized";
  timeMs: number;
};

async function fileToCanvas(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

/** Runs each selected image through the exact same recognizeCard()/matchScannedCardAction() the live scanner uses — assumes each photo is already framed/cropped to just the card, like what the camera capture step produces. */
export function ScannerFixtureTester() {
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setRunning(true);
    setRows([]);
    const files = Array.from(fileList);
    const results: ReportRow[] = [];

    for (const file of files) {
      setProgress(`Analyse de ${file.name}...`);
      const start = performance.now();
      try {
        const canvas = await fileToCanvas(file);

        let detection = null;
        try {
          detection = await detectCardQuad(canvas, { debug: false });
        } catch (err) {
          console.error("[scanner-fixtures] opencv-detection-error", err);
        }
        const rectification = await rectifyCard(canvas, detection?.quad ?? null, detection?.score ?? null);
        const rectifiedCanvas = await blobToCanvas(rectification.image);

        const recognition = await recognizeCard(rectifiedCanvas, { debug: false });
        const matchResult = await matchScannedCardAction({
          nameCandidates: recognition.nameCandidates.map((c) => c.normalizedText),
          codeCandidates: recognition.codeCandidates.map((c) => c.normalizedText),
        });
        const resolved = matchResult.resolvedCardId
          ? matchResult.candidates.find((c) => c.card.id === matchResult.resolvedCardId)
          : undefined;
        const bestGuess = matchResult.candidates[0];
        const status: ReportRow["status"] = resolved ? "recognized" : bestGuess ? "ambiguous" : "unrecognized";

        results.push({
          fileName: file.name,
          quadFound: !!detection?.quad,
          quadScore: detection?.score ?? null,
          usedFallback: rectification.usedFallback,
          ocrName: recognition.rawName || "—",
          ocrCode: recognition.setCode ?? "—",
          matchedCard: resolved
            ? (resolved.card.nameFr || resolved.card.name)
            : bestGuess
              ? `? ${bestGuess.card.nameFr || bestGuess.card.name}`
              : "—",
          score: bestGuess?.score ?? null,
          status,
          timeMs: Math.round(performance.now() - start),
        });
      } catch (err) {
        results.push({
          fileName: file.name,
          quadFound: false,
          quadScore: null,
          usedFallback: true,
          ocrName: "erreur",
          ocrCode: "erreur",
          matchedCard: err instanceof Error ? err.message : String(err),
          score: null,
          status: "unrecognized",
          timeMs: Math.round(performance.now() - start),
        });
      }
      setRows([...results]);
    }

    setProgress("");
    setRunning(false);
  }

  const recognizedCount = rows.filter((r) => r.status === "recognized").length;

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6">
      <div>
        <h1 className="text-xl font-semibold">Test terrain du scanner (fixtures locales)</h1>
        <p className="text-sm text-muted-foreground">
          Sélectionnez des photos de cartes déjà cadrées (dossier local non commité — voir .gitignore). Objectif
          minimum avant le multi-cartes : au moins 8 cartes correctement reconnues sur 10, sur plusieurs lots FR et
          EN.
        </p>
      </div>

      <input type="file" accept="image/*" multiple disabled={running} onChange={(e) => handleFiles(e.target.files)} />

      {progress ? <p className="text-sm text-muted-foreground">{progress}</p> : null}

      {rows.length > 0 ? (
        <>
          <p className="text-sm font-medium">
            {recognizedCount}/{rows.length} cartes reconnues automatiquement
          </p>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted">
                <tr>
                  <th className="p-2">Fichier</th>
                  <th className="p-2">Quad</th>
                  <th className="p-2">Score quad</th>
                  <th className="p-2">Fallback</th>
                  <th className="p-2">Nom OCR</th>
                  <th className="p-2">Code OCR</th>
                  <th className="p-2">Carte retenue</th>
                  <th className="p-2">Score</th>
                  <th className="p-2">Statut</th>
                  <th className="p-2">Temps</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2 font-mono">{row.fileName}</td>
                    <td className="p-2">{row.quadFound ? "oui" : "non"}</td>
                    <td className="p-2">{row.quadScore !== null ? Math.round(row.quadScore * 100) / 100 : "—"}</td>
                    <td className="p-2">{row.usedFallback ? "oui" : "non"}</td>
                    <td className="p-2">{row.ocrName}</td>
                    <td className="p-2 font-mono">{row.ocrCode}</td>
                    <td className="p-2">{row.matchedCard}</td>
                    <td className="p-2">{row.score ?? "—"}</td>
                    <td className="p-2">{row.status}</td>
                    <td className="p-2">{row.timeMs}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
