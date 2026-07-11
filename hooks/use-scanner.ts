"use client";

import { useCallback, useState } from "react";
import { extractCardName, type OcrResult } from "@/lib/ocr";
import { searchCardsFromScanAction } from "@/lib/actions/scanner";
import type { CatalogCard } from "@/components/collection/add-card-form";

/**
 * Steps map 1:1 to the UX flow: Caméra → Analyse → Recherche →
 * Confirmation → Ajout. "results" is the extra state for when the search
 * returns 0 or several matches and needs a user pick before "confirm".
 */
export type ScannerStep = "camera" | "preview" | "analyzing" | "searching" | "results" | "confirm" | "done";

export function useScanner() {
  const [step, setStep] = useState<ScannerStep>("camera");
  const [capturedImage, setCapturedImage] = useState<Blob | null>(null);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const [searchResults, setSearchResults] = useState<CatalogCard[]>([]);
  const [selectedCard, setSelectedCard] = useState<CatalogCard | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCapture = useCallback((blob: Blob) => {
    setCapturedImage(blob);
    setError(null);
    setStep("preview");
  }, []);

  const retake = useCallback(() => {
    setCapturedImage(null);
    setOcrResult(null);
    setSearchResults([]);
    setSelectedCard(null);
    setError(null);
    setStep("camera");
  }, []);

  const analyze = useCallback(async () => {
    if (!capturedImage) return;
    setError(null);

    setStep("analyzing");
    let recognized: OcrResult;
    try {
      recognized = await extractCardName(capturedImage);
    } catch {
      setError("ocr");
      setStep("preview");
      return;
    }
    setOcrResult(recognized);

    setStep("searching");
    try {
      const matches = recognized.name ? await searchCardsFromScanAction({ query: recognized.name }) : [];
      setSearchResults(matches);
      if (matches.length === 1) {
        setSelectedCard(matches[0]);
        setStep("confirm");
      } else {
        setStep("results");
      }
    } catch {
      setError("search");
      setStep("preview");
    }
  }, [capturedImage]);

  const selectCard = useCallback((card: CatalogCard) => {
    setSelectedCard(card);
    setStep("confirm");
  }, []);

  const backToResults = useCallback(() => {
    setSelectedCard(null);
    setStep(searchResults.length > 0 ? "results" : "preview");
  }, [searchResults]);

  const markDone = useCallback(() => setStep("done"), []);

  return {
    step,
    capturedImage,
    ocrResult,
    searchResults,
    selectedCard,
    error,
    handleCapture,
    retake,
    analyze,
    selectCard,
    backToResults,
    markDone,
  };
}
