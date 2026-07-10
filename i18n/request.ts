import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE_NAME, type Locale } from "./locales";

/**
 * No URL prefix is used for locales (routes stay /dashboard, /collection…),
 * so the locale is resolved per-request instead of from a URL segment:
 * 1. `NEXT_LOCALE` cookie — fast path, kept in sync with `profiles.locale`
 *    on login and whenever the user changes it in /settings.
 * 2. The authenticated user's saved `profiles.locale` — covers the first
 *    request on a new device/browser before the cookie exists.
 * 3. `Accept-Language` header, then the hard `fr` fallback.
 */
async function resolveLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  if (isLocale(cookieLocale)) return cookieLocale;

  try {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { db } = await import("@/lib/db");
      const { profiles } = await import("@/lib/db/schema");
      const { eq } = await import("drizzle-orm");
      const [profile] = await db
        .select({ locale: profiles.locale })
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1);
      if (isLocale(profile?.locale)) return profile.locale;
    }
  } catch {
    // Best-effort only — fall through to header/default resolution.
  }

  const headerList = await headers();
  const acceptLanguage = headerList.get("accept-language") ?? "";
  if (acceptLanguage.toLowerCase().startsWith("en")) return "en";

  return DEFAULT_LOCALE;
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
