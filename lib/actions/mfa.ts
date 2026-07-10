"use server";

import { getTranslations } from "next-intl/server";
import { insertAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";

type MfaResult<T extends object = object> =
  | ({ status: "success" } & T)
  | { status: "error"; error: string };

export async function enrollMfaAction(): Promise<
  MfaResult<{ factorId: string; qrCode: string; secret: string }>
> {
  const t = await getTranslations("settings.security.mfa");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
  if (error) return { status: "error", error: t("enrollStartError") };
  return {
    status: "success",
    factorId: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

export async function confirmMfaEnrollmentAction(factorId: string, code: string): Promise<MfaResult> {
  const t = await getTranslations("settings.security.mfa");
  const supabase = await createClient();

  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
    factorId,
  });
  if (challengeError) return { status: "error", error: t("invalidCode") };

  const { data, error } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code,
  });
  if (error || !data.user) return { status: "error", error: t("invalidCode") };

  await insertAuditLog(data.user.id, "auth.mfa_enrolled");
  return { status: "success" };
}

export async function cancelMfaEnrollmentAction(factorId: string): Promise<MfaResult> {
  const supabase = await createClient();
  await supabase.auth.mfa.unenroll({ factorId });
  return { status: "success" };
}

export async function disableMfaAction(factorId: string): Promise<MfaResult> {
  const t = await getTranslations("settings.security.mfa");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    return { status: "error", error: t("disableError") };
  }

  if (user) await insertAuditLog(user.id, "auth.mfa_disabled");
  return { status: "success" };
}
