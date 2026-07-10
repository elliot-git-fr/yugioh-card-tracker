import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/components/auth/auth-card";
import { MfaChallengeForm } from "@/components/auth/mfa-challenge-form";

export default async function MfaChallengePage({
  searchParams,
}: {
  searchParams: Promise<{ factorId?: string; challengeId?: string }>;
}) {
  const params = await searchParams;
  if (!params.factorId || !params.challengeId) {
    redirect("/login");
  }

  const t = await getTranslations("auth.mfaChallenge");

  return (
    <AuthCard title={t("title")} description={t("description")}>
      <MfaChallengeForm factorId={params.factorId} challengeId={params.challengeId} />
    </AuthCard>
  );
}
