import Link from "next/link";
import { RegisterForm } from "@/components/auth/register-form";
import { AuthCard } from "@/components/auth/auth-card";

export default function RegisterPage() {
  return (
    <AuthCard
      title="Créer un compte"
      description="Commencez à suivre votre collection"
      footer={
        <>
          Déjà un compte ?{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
