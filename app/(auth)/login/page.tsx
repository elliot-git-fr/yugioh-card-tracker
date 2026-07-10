import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/auth/login-form";
import { AuthCard } from "@/components/auth/auth-card";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; reset?: string; deleted?: string }>;
}) {
  const params = await searchParams;
  const t = await getTranslations("auth.login");

  return (
    <AuthCard
      title={t("title")}
      description={t("description")}
      footer={
        <>
          {t("noAccount")}{" "}
          <Link href="/register" className="font-medium text-foreground hover:underline">
            {t("createAccount")}
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {params.registered ? (
          <p className="rounded-md bg-muted p-3 text-sm">{t("registeredMessage")}</p>
        ) : null}
        {params.reset ? <p className="rounded-md bg-muted p-3 text-sm">{t("resetMessage")}</p> : null}
        {params.deleted ? <p className="rounded-md bg-muted p-3 text-sm">{t("deletedMessage")}</p> : null}
        <LoginForm />
      </div>
    </AuthCard>
  );
}
