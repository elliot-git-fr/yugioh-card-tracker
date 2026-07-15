/**
 * Manual verification for the handle_new_user trigger (drizzle/0012).
 * NOT part of `pnpm test` — needs a live Supabase project and creates/
 * deletes one real throwaway user. Run it only AFTER 0012 is applied.
 *
 * Usage:
 *   npx tsx scripts/test-signup-profile.ts
 *
 * Requires (same as scripts/test-rls.ts):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DATABASE_URL = process.env.DATABASE_URL;
if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !DATABASE_URL) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / DATABASE_URL");
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
const sql = postgres(DATABASE_URL, { prepare: false });

type Result = { name: string; pass: boolean; detail?: string };
const results: Result[] = [];
function record(name: string, pass: boolean, detail?: string) {
  results.push({ name, pass, detail });
  console.info(`${pass ? "✅" : "❌"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  const email = `signup-test-${Date.now()}@example.com`;
  let userId: string | null = null;

  try {
    const { data, error } = await admin.auth.admin.createUser({ email, password: `Test-${crypto.randomUUID()}`, email_confirm: true });
    if (error || !data.user) throw new Error(`Could not create test user: ${error?.message}`);
    userId = data.user.id;

    const [profile] = await sql`select id, email, locale, preferred_card_language from profiles where id = ${userId}`;

    record("profiles row exists immediately after signup", !!profile);
    record("profiles.id matches the new auth user id", profile?.id === userId);
    record("profiles.email matches", profile?.email === email);
    record("profiles.locale defaults to fr", profile?.locale === "fr");
    record("profiles.preferred_card_language defaults to fr", profile?.preferred_card_language === "fr");

    const [{ count: countBefore }] = await sql`select count(*)::int as count from profiles where id = ${userId}`;
    // Re-run the same idempotent insert the trigger performs — must not create a duplicate or error.
    await sql`insert into profiles (id, email) values (${userId}, ${email}) on conflict (id) do nothing`;
    const [{ count: countAfter }] = await sql`select count(*)::int as count from profiles where id = ${userId}`;
    record("re-inserting the same id stays idempotent (no duplicate row)", countBefore === 1 && countAfter === 1);

    const { error: duplicateSignupErr } = await admin.auth.admin.createUser({ email, password: `Test-${crypto.randomUUID()}` });
    record("signing up again with the same email is rejected (no duplicate user/profile)", !!duplicateSignupErr);
  } finally {
    if (userId) {
      await sql`delete from profiles where id = ${userId}`;
      await admin.auth.admin.deleteUser(userId);
    }
    await sql.end();
  }

  const failed = results.filter((r) => !r.pass);
  console.info(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length > 0) {
    console.error(`${failed.length} check(s) FAILED.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("test-signup-profile script crashed:", err);
  process.exit(1);
});
