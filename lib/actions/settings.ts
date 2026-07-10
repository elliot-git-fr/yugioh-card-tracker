"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { profiles } from "@/lib/db/schema";
import { withUserRLS } from "@/lib/db/with-rls";
import { createClient } from "@/lib/supabase/server";
import { LOCALE_COOKIE_NAME } from "@/i18n/locales";
import { localeSchema, preferredCardLanguageSchema } from "@/lib/validations/settings";

type SettingsResult = { status: "success" } | { status: "error"; error: string };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function updateLocaleAction(input: unknown): Promise<SettingsResult> {
  try {
    const user = await requireUser();
    const { locale } = localeSchema.parse(input);

    await withUserRLS(user.id, (tx) => tx.update(profiles).set({ locale }).where(eq(profiles.id, user.id)));

    const cookieStore = await cookies();
    cookieStore.set(LOCALE_COOKIE_NAME, locale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });

    return { status: "success" };
  } catch {
    return { status: "error", error: "update_failed" };
  }
}

export async function updatePreferredCardLanguageAction(input: unknown): Promise<SettingsResult> {
  try {
    const user = await requireUser();
    const { preferredCardLanguage } = preferredCardLanguageSchema.parse(input);

    await withUserRLS(user.id, (tx) =>
      tx.update(profiles).set({ preferredCardLanguage }).where(eq(profiles.id, user.id)),
    );

    return { status: "success" };
  } catch {
    return { status: "error", error: "update_failed" };
  }
}
