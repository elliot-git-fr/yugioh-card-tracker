import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { ScannerView } from "@/components/scanner/scanner-view";

export default async function ScannerPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profile] = await db
    .select({ preferredCardLanguage: profiles.preferredCardLanguage })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  return <ScannerView defaultLanguage={profile?.preferredCardLanguage ?? "fr"} />;
}
