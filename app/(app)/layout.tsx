import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { SIDEBAR_COOKIE_NAME } from "@/components/layout/sidebar-constants";
import { Header } from "@/components/layout/header";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const cookieStore = await cookies();
  const defaultCollapsed = cookieStore.get(SIDEBAR_COOKIE_NAME)?.value === "1";

  return (
    <AppShell defaultCollapsed={defaultCollapsed} header={<Header email={user.email ?? ""} />}>
      {children}
    </AppShell>
  );
}
