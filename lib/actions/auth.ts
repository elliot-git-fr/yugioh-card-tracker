"use server";

import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LOCALE_COOKIE_NAME, isLocale } from "@/i18n/locales";
import { insertAuditLog } from "@/lib/audit";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { createClient } from "@/lib/supabase/server";
import {
  createDeleteAccountSchema,
  createForgotPasswordSchema,
  createLoginSchema,
  createMfaVerifySchema,
  createRegisterSchema,
  createResetPasswordSchema,
} from "@/lib/validations/auth";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
} | null;

/**
 * Stamps the NEXT_LOCALE cookie from the user's saved preference right
 * after authentication, so the very next request (the redirect target)
 * already renders in the right language instead of falling back to the
 * per-request DB lookup in i18n/request.ts.
 */
async function syncLocaleCookie(userId: string) {
  const [profile] = await db
    .select({ locale: profiles.locale })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);
  if (!isLocale(profile?.locale)) return;
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, profile.locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

async function rateLimitError() {
  const t = await getTranslations("errors");
  return t("rateLimited");
}

export async function registerAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const tValidation = await getTranslations("auth.validation");
  const t = await getTranslations("auth.register");

  const parsed = createRegisterSchema(tValidation).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const ip = await getClientIp();
  const { success } = await checkRateLimit("register", ip);
  if (!success) return { error: await rateLimitError() };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: t("genericError") };
  }

  await insertAuditLog(data.user?.id ?? null, "auth.register", { email: parsed.data.email });
  redirect("/login?registered=1");
}

export async function loginAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const tValidation = await getTranslations("auth.validation");
  const t = await getTranslations("auth.login");

  const parsed = createLoginSchema(tValidation).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const ip = await getClientIp();
  const [byIp, byEmail] = await Promise.all([
    checkRateLimit("login", `ip:${ip}`),
    checkRateLimit("login", `email:${parsed.data.email}`),
  ]);
  if (!byIp.success || !byEmail.success) {
    return { error: await rateLimitError() };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    await insertAuditLog(null, "auth.login_failed", { email: parsed.data.email });
    return { error: t("genericError") };
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.nextLevel !== aal.currentLevel) {
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totpFactor = factors?.totp.find((f) => f.status === "verified");
    if (totpFactor) {
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: totpFactor.id,
      });
      if (!challengeError) {
        redirect(
          `/mfa-challenge?factorId=${totpFactor.id}&challengeId=${challenge.id}`,
        );
      }
    }
  }

  await syncLocaleCookie(data.user.id);
  await insertAuditLog(data.user.id, "auth.login", { email: parsed.data.email });
  redirect("/dashboard");
}

export async function verifyMfaAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const tValidation = await getTranslations("auth.validation");
  const t = await getTranslations("auth.mfaChallenge");

  const parsed = createMfaVerifySchema(tValidation).safeParse({
    factorId: formData.get("factorId"),
    challengeId: formData.get("challengeId"),
    code: formData.get("code"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const ip = await getClientIp();
  const { success } = await checkRateLimit("mfa-verify", ip);
  if (!success) return { error: await rateLimitError() };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.verify({
    factorId: parsed.data.factorId,
    challengeId: parsed.data.challengeId,
    code: parsed.data.code,
  });

  if (error || !data.user) {
    return { error: t("invalidCode") };
  }

  await syncLocaleCookie(data.user.id);
  await insertAuditLog(data.user.id, "auth.login", { via: "mfa" });
  redirect("/dashboard");
}

export async function forgotPasswordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const tValidation = await getTranslations("auth.validation");

  const parsed = createForgotPasswordSchema(tValidation).safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const ip = await getClientIp();
  const { success } = await checkRateLimit("forgot-password", ip);
  if (!success) return { error: await rateLimitError() };

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/confirm?type=recovery&next=/reset-password`,
  });

  await insertAuditLog(null, "auth.password_reset_requested", { email: parsed.data.email });
  // Always return the same success state, whether or not the email exists.
  return { error: undefined };
}

export async function resetPasswordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const tValidation = await getTranslations("auth.validation");
  const t = await getTranslations("auth.resetPassword");

  const parsed = createResetPasswordSchema(tValidation).safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: t("expiredError") };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { error: t("genericError") };
  }

  await insertAuditLog(user.id, "auth.password_reset_completed");
  redirect("/login?reset=1");
}

export async function logoutAction() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  await supabase.auth.signOut();
  if (user) await insertAuditLog(user.id, "auth.logout");
  redirect("/login");
}

export async function deleteAccountAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const tValidation = await getTranslations("auth.validation");
  const t = await getTranslations("settings.security.dangerZone");
  const tErrors = await getTranslations("errors");

  const parsed = createDeleteAccountSchema(tValidation, t("confirmationWord"), t("confirmationMismatch")).safeParse({
    password: formData.get("password"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return { error: tErrors("sessionExpired") };
  }

  // Re-authenticate before a destructive, irreversible action.
  const { error: reauthError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.password,
  });
  if (reauthError) {
    return { error: t("wrongPassword") };
  }

  await insertAuditLog(user.id, "account.deleted", { email: user.email });

  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return { error: t("genericError") };
  }

  redirect("/login?deleted=1");
}
