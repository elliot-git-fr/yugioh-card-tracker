import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { RegisterForm } from "@/components/auth/register-form";
import { AuthCard } from "@/components/auth/auth-card";

export default async function RegisterPage() {
  const t = await getTranslations("auth.register");

  return (
    <AuthCard
      title={t("title")}
      description={t("description")}
      footer={
        <>
          {t("hasAccount")}{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            {t("login")}
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
