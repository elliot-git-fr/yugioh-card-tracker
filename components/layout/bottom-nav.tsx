"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NAV_ITEMS } from "./nav-items";

// Icon-only by design: this component only ever renders below the md
// breakpoint (see className below), where 6 items with visible text labels
// no longer fit on a phone-width screen without wrapping/overflowing.
// Labels are kept for screen readers (aria-label) and, on devices with a
// pointer/hover capability (e.g. a tablet with a trackpad), as a tooltip.
export function BottomNav() {
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <nav
      aria-label={t("mainNavigation")}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const label = t(item.labelKey);
        return (
          <Tooltip key={item.href}>
            <TooltipTrigger
              render={
                <Link
                  href={item.href}
                  aria-label={label}
                  className={cn(
                    "flex flex-1 items-center justify-center py-3",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                />
              }
            >
              <item.icon className="size-5" />
            </TooltipTrigger>
            <TooltipContent side="top">{label}</TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}
