import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LocaleSelect } from "@/components/settings/locale-select";
import { PreferredCardLanguageSelect } from "@/components/settings/preferred-card-language-select";
import { ThemeSelect } from "@/components/settings/theme-select";
import { SecuritySettings } from "@/components/settings/security-settings";
import { ImportExportSettings } from "@/components/settings/import-export-settings";
import { DangerZone } from "@/components/settings/danger-zone";
import type { Locale } from "@/i18n/locales";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [[profile], { data: mfaData }] = await Promise.all([
    db
      .select({ locale: profiles.locale, preferredCardLanguage: profiles.preferredCardLanguage })
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1),
    supabase.auth.mfa.listFactors(),
  ]);
  const verifiedTotp = mfaData?.totp.find((f) => f.status === "verified") ?? null;

  const t = await getTranslations("settings");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("account.title")}</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("language.title")}</CardTitle>
          <CardDescription>{t("language.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("language.interfaceLanguage")}</p>
            <LocaleSelect initialLocale={(profile?.locale as Locale) ?? "fr"} />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("language.preferredCardLanguage")}</p>
            <p className="text-xs text-muted-foreground">{t("language.preferredCardLanguageDescription")}</p>
            <PreferredCardLanguageSelect initialValue={profile?.preferredCardLanguage ?? "fr"} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("appearance.title")}</CardTitle>
          <CardDescription>{t("appearance.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeSelect />
        </CardContent>
      </Card>

      <SecuritySettings initialFactor={verifiedTotp ? { id: verifiedTotp.id, status: verifiedTotp.status } : null} />

      <ImportExportSettings />

      <DangerZone />
    </div>
  );
}
