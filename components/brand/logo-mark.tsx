import { cn } from "@/lib/utils";

/**
 * Original brand mark: a minimalist card silhouette with a folded corner
 * (never the official Yu-Gi-Oh! logo or a reproduced card). Strictly
 * monochrome — drawn with `currentColor` so it inherits `text-foreground`
 * and adapts to light/dark automatically. Matches the stroke-icon style
 * (Lucide) used everywhere else in the app for visual consistency.
 * See app/icon.svg for the static favicon variant.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("size-6 text-foreground", className)}
    >
      <path d="M7 3H13L18 8V19A2 2 0 0 1 16 21H7A2 2 0 0 1 5 19V5A2 2 0 0 1 7 3Z" />
      <path d="M13 3V8H18" />
    </svg>
  );
}
