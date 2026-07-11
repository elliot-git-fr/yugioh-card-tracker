import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MfaSection } from "@/components/auth/mfa-section";

export async function SecuritySettings({ initialFactor }: { initialFactor: { id: string; status: string } | null }) {
  const t = await getTranslations("settings.security");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("mfa.title")}</CardTitle>
        <CardDescription>{t("mfa.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <MfaSection initialFactor={initialFactor} />
      </CardContent>
    </Card>
  );
}
