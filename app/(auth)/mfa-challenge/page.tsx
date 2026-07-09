import { redirect } from "next/navigation";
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

  return (
    <AuthCard
      title="Vérification en deux étapes"
      description="Saisissez le code généré par votre application d'authentification"
    >
      <MfaChallengeForm factorId={params.factorId} challengeId={params.challengeId} />
    </AuthCard>
  );
}
