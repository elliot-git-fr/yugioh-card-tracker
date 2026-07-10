import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { CollectionView } from "@/components/collection/collection-view";

export default async function CollectionPage() {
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

  const t = await getTranslations("collection");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <CollectionView defaultLanguage={profile?.preferredCardLanguage ?? "fr"} />
    </div>
  );
}
