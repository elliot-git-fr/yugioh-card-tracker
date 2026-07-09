import { LayoutDashboard, Library, Settings, ShieldCheck } from "lucide-react";

// Phase 1 scope only. Scanner, Produits, Extensions, Stats and Market Watch
// are on the roadmap (phases 2-5) and will be added here once built.
export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/collection", label: "Collection", icon: Library },
  { href: "/settings", label: "Paramètres", icon: Settings },
  { href: "/settings/security", label: "Sécurité", icon: ShieldCheck },
] as const;
