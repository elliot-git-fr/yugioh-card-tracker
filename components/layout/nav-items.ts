import { BookOpen, LayoutDashboard, Library, Settings, ShieldCheck } from "lucide-react";

// Wishlist/Extensions/Decks (roadmap Lot 2+) will be added here once built.
// `labelKey` resolves against the "nav" messages namespace.
export const NAV_ITEMS = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
  { href: "/catalogue", labelKey: "catalogue", icon: BookOpen },
  { href: "/collection", labelKey: "collection", icon: Library },
  { href: "/settings", labelKey: "settings", icon: Settings },
  { href: "/settings/security", labelKey: "security", icon: ShieldCheck },
] as const;
