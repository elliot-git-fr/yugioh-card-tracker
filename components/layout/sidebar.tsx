"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LogoMark } from "@/components/brand/logo-mark";
import { NAV_ITEMS } from "./nav-items";

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden h-screen shrink-0 flex-col border-r bg-background py-6 transition-[width] duration-200 md:flex",
        collapsed ? "w-16 px-2" : "w-60 px-4",
      )}
    >
      <div className={cn("mb-8 flex items-center gap-2", collapsed ? "justify-center px-0" : "px-2")}>
        <Link href="/dashboard" aria-label={t("brand")}>
          <LogoMark className="size-7 shrink-0" />
        </Link>
        {!collapsed ? (
          <Link href="/dashboard" className="text-sm font-semibold tracking-tight">
            {t("brand")}
          </Link>
        ) : null}
      </div>

      <nav
        id="app-sidebar-nav"
        aria-label={t("mainNavigation")}
        className="flex flex-1 flex-col gap-1 overflow-y-auto"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const linkClassName = cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            collapsed && "justify-center px-0",
            active
              ? "bg-secondary text-secondary-foreground"
              : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
          );
          const content = (
            <>
              <item.icon className="size-4" />
              {!collapsed ? t(item.labelKey) : null}
            </>
          );

          if (!collapsed) {
            return (
              <Link key={item.href} href={item.href} className={linkClassName}>
                {content}
              </Link>
            );
          }

          return (
            <Tooltip key={item.href}>
              <TooltipTrigger
                render={<Link href={item.href} aria-label={t(item.labelKey)} className={linkClassName} />}
              >
                {content}
              </TooltipTrigger>
              <TooltipContent side="right">{t(item.labelKey)}</TooltipContent>
            </Tooltip>
          );
        })}
      </nav>

      <Button
        variant="ghost"
        size="icon"
        onClick={onToggle}
        aria-expanded={!collapsed}
        aria-controls="app-sidebar-nav"
        aria-label={collapsed ? t("expandSidebar") : t("collapseSidebar")}
        className={cn("mt-2 shrink-0", collapsed ? "self-center" : "self-end")}
      >
        {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
      </Button>
    </aside>
  );
}
