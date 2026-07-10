import { BarChart3, BookOpen, LayoutDashboard, Library, Settings } from "lucide-react";

// Wishlist/Decks (roadmap Lot 2+/3) will be added here once built.
// `labelKey` resolves against the "nav" messages namespace.
// Security lives under /settings/security as a sub-section, reached via the
// link on the Settings page — it does not get its own top-level nav entry.
export const NAV_ITEMS = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
  { href: "/catalogue", labelKey: "catalogue", icon: BookOpen },
  { href: "/collection", labelKey: "collection", icon: Library },
  { href: "/collection-progress", labelKey: "collectionProgress", icon: BarChart3 },
  { href: "/settings", labelKey: "settings", icon: Settings },
] as const;
