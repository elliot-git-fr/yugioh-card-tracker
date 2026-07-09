import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { AuthCard } from "@/components/auth/auth-card";

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Nouveau mot de passe" description="Choisissez un nouveau mot de passe">
      <ResetPasswordForm />
    </AuthCard>
  );
}
