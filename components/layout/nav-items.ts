import { BarChart3, BookOpen, LayoutDashboard, Library, ScanLine, Settings } from "lucide-react";

// Wishlist/Decks (roadmap Lot 2+/3) will be added here once built.
// `labelKey` resolves against the "nav" messages namespace.
// Security and import/export live as sections inside the single /settings
// page — neither gets its own top-level nav entry or route.
// /scanner intentionally has no shared (app) layout (full-screen camera UI).
export const NAV_ITEMS = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
  { href: "/catalogue", labelKey: "catalogue", icon: BookOpen },
  { href: "/collection", labelKey: "collection", icon: Library },
  { href: "/scanner", labelKey: "scanner", icon: ScanLine },
  { href: "/collection-progress", labelKey: "collectionProgress", icon: BarChart3 },
  { href: "/settings", labelKey: "settings", icon: Settings },
] as const;
