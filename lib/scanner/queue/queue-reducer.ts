import type { ScannedCatalogCard } from "@/lib/actions/scanner";
import type { ScoredCandidate } from "@/lib/scanner/matching/score-candidates";

export type QueueItemStatus = "recognized" | "ambiguous" | "failed";

export type QueueItem = {
  id: string;
  status: QueueItemStatus;
  card: ScannedCatalogCard | null;
  candidates: ScoredCandidate<ScannedCatalogCard>[];
  rawName: string;
  quantity: number;
  thumbnailDataUrl: string;
};

const MIN_QUANTITY = 1;
const MAX_QUANTITY = 999;

export function addQueueItem(queue: QueueItem[], item: QueueItem): QueueItem[] {
  return [...queue, item];
}

export function removeQueueItem(queue: QueueItem[], id: string): QueueItem[] {
  return queue.filter((item) => item.id !== id);
}

export function updateQueueItemQuantity(queue: QueueItem[], id: string, quantity: number): QueueItem[] {
  const clamped = Math.max(MIN_QUANTITY, Math.min(MAX_QUANTITY, Math.round(quantity)));
  return queue.map((item) => (item.id === id ? { ...item, quantity: clamped } : item));
}

export function correctQueueItem(queue: QueueItem[], id: string, card: ScannedCatalogCard): QueueItem[] {
  return queue.map((item) => (item.id === id ? { ...item, status: "recognized", card, candidates: [] } : item));
}

export function recognizedItems(queue: QueueItem[]): QueueItem[] {
  return queue.filter((item) => item.status === "recognized" && item.card !== null);
}

export function totalRecognizedQuantity(queue: QueueItem[]): number {
  return recognizedItems(queue).reduce((sum, item) => sum + item.quantity, 0);
}
