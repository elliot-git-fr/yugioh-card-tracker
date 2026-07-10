"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Sidebar } from "./sidebar";
import { BottomNav } from "./bottom-nav";
import { SIDEBAR_COOKIE_NAME } from "./sidebar-constants";

function setSidebarCookie(collapsed: boolean) {
  document.cookie = `${SIDEBAR_COOKIE_NAME}=${collapsed ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
}

export function AppShell({
  defaultCollapsed,
  header,
  children,
}: {
  defaultCollapsed: boolean;
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    setSidebarCookie(next);
  }

  return (
    <div className="min-h-screen">
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className={cn("flex min-h-screen flex-col transition-[margin] duration-200", collapsed ? "md:ml-16" : "md:ml-60")}>
        {header}
        <main className="flex-1 px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-8 md:pb-6">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
