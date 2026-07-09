"use server";

import { redirect } from "next/navigation";
import { insertAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { createClient } from "@/lib/supabase/server";
import {
  deleteAccountSchema,
  forgotPasswordSchema,
  loginSchema,
  mfaVerifySchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
} | null;

// Generic message on purpose: never confirm/deny whether an email is
// registered (avoids account enumeration).
const GENERIC_AUTH_ERROR = "E-mail ou mot de passe incorrect.";
const RATE_LIMIT_ERROR = "Trop de tentatives. Réessayez dans quelques minutes.";

export async function registerAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const ip = await getClientIp();
  const { success } = await checkRateLimit("register", ip);
  if (!success) return { error: RATE_LIMIT_ERROR };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "Impossible de créer le compte. Réessayez plus tard." };
  }

  await insertAuditLog(data.user?.id ?? null, "auth.register", { email: parsed.data.email });
  redirect("/login?registered=1");
}

export async function loginAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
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
    return { error: RATE_LIMIT_ERROR };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    await insertAuditLog(null, "auth.login_failed", { email: parsed.data.email });
    return { error: GENERIC_AUTH_ERROR };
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

  await insertAuditLog(data.user.id, "auth.login", { email: parsed.data.email });
  redirect("/dashboard");
}

export async function verifyMfaAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = mfaVerifySchema.safeParse({
    factorId: formData.get("factorId"),
    challengeId: formData.get("challengeId"),
    code: formData.get("code"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const ip = await getClientIp();
  const { success } = await checkRateLimit("mfa-verify", ip);
  if (!success) return { error: RATE_LIMIT_ERROR };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.verify({
    factorId: parsed.data.factorId,
    challengeId: parsed.data.challengeId,
    code: parsed.data.code,
  });

  if (error || !data.user) {
    return { error: "Code de vérification invalide." };
  }

  await insertAuditLog(data.user.id, "auth.login", { via: "mfa" });
  redirect("/dashboard");
}

export async function forgotPasswordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const ip = await getClientIp();
  const { success } = await checkRateLimit("forgot-password", ip);
  if (!success) return { error: RATE_LIMIT_ERROR };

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
  const parsed = resetPasswordSchema.safeParse({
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
    return { error: "Session expirée, redemandez un lien de réinitialisation." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { error: "Impossible de mettre à jour le mot de passe." };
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
  const parsed = deleteAccountSchema.safeParse({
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
    return { error: "Session expirée." };
  }

  // Re-authenticate before a destructive, irreversible action.
  const { error: reauthError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.password,
  });
  if (reauthError) {
    return { error: "Mot de passe incorrect." };
  }

  await insertAuditLog(user.id, "account.deleted", { email: user.email });

  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return { error: "Impossible de supprimer le compte. Contactez le support." };
  }

  redirect("/login?deleted=1");
}
