import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { AuthCard } from "@/components/auth/auth-card";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; reset?: string; deleted?: string }>;
}) {
  const params = await searchParams;

  return (
    <AuthCard
      title="Connexion"
      description="Accédez à votre collection"
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link href="/register" className="font-medium text-foreground hover:underline">
            Créer un compte
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {params.registered ? (
          <p className="rounded-md bg-muted p-3 text-sm">
            Compte créé. Vérifiez votre boîte mail pour confirmer votre adresse.
          </p>
        ) : null}
        {params.reset ? (
          <p className="rounded-md bg-muted p-3 text-sm">Mot de passe mis à jour, vous pouvez vous connecter.</p>
        ) : null}
        {params.deleted ? (
          <p className="rounded-md bg-muted p-3 text-sm">Compte supprimé.</p>
        ) : null}
        <LoginForm />
      </div>
    </AuthCard>
  );
}
