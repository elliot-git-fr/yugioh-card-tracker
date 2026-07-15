/**
 * Manual RLS verification script — NOT part of `pnpm test` (it needs a
 * live Supabase project and creates/deletes two real throwaway users).
 * Run it AFTER applying drizzle/0010_enable_complete_rls.sql, ideally
 * against a staging project first.
 *
 * Usage:
 *   npx tsx scripts/test-rls.ts
 *
 * Requires these env vars (same as the app's .env.local):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * The script creates two temporary users (A and B), exercises every
 * expectation from Phase 4 of the security review, prints a pass/fail
 * report, and deletes both users (and anything they created) at the end
 * regardless of outcome.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

type Result = { name: string; pass: boolean; detail?: string };
const results: Result[] = [];

function record(name: string, pass: boolean, detail?: string) {
  results.push({ name, pass, detail });
  console.info(`${pass ? "✅" : "❌"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function createTestUser(email: string) {
  const password = `Test-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`Could not create test user ${email}: ${error?.message}`);

  const client = createClient(SUPABASE_URL!, ANON_KEY!);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw new Error(`Could not sign in as ${email}: ${signInError.message}`);

  return { id: data.user.id, client };
}

async function main() {
  const suffix = Date.now();
  const userA = await createTestUser(`rls-test-a-${suffix}@example.com`);
  const userB = await createTestUser(`rls-test-b-${suffix}@example.com`);
  const anon = createClient(SUPABASE_URL!, ANON_KEY!);

  try {
    // --- Private data: user_collection ---
    // Needs one real card row to reference; read via service role (bypasses RLS, fine for test setup).
    const { data: anyCard } = await admin.from("cards").select("id").limit(1).maybeSingle();
    if (!anyCard) throw new Error("No card rows found — sync the catalogue before running this script.");

    const { data: insertedA, error: insertAErr } = await userA.client
      .from("user_collection")
      .insert({ user_id: userA.id, card_id: anyCard.id, quantity: 1 })
      .select("id")
      .single();
    record("A can insert their own collection row", !insertAErr && !!insertedA, insertAErr?.message);

    const { data: selectOwn } = await userA.client.from("user_collection").select("id").eq("id", insertedA?.id ?? "");
    record("A can read their own row back", (selectOwn?.length ?? 0) === 1);

    const { data: bSeesA } = await userB.client.from("user_collection").select("id").eq("id", insertedA?.id ?? "");
    record("B cannot read A's row (empty result, not an error)", (bSeesA?.length ?? 0) === 0);

    const { data: bUpdateA } = await userB.client
      .from("user_collection")
      .update({ quantity: 999 })
      .eq("id", insertedA?.id ?? "")
      .select("id");
    record("B's update of A's row affects zero rows", (bUpdateA?.length ?? 0) === 0);

    const { data: bDeleteA } = await userB.client.from("user_collection").delete().eq("id", insertedA?.id ?? "").select("id");
    record("B's delete of A's row affects zero rows", (bDeleteA?.length ?? 0) === 0);

    const { error: forgedInsertErr } = await userA.client
      .from("user_collection")
      .insert({ user_id: userB.id, card_id: anyCard.id, quantity: 1 });
    record("A cannot insert a row with a forged user_id belonging to B", !!forgedInsertErr);

    const { data: anonRead } = await anon.from("user_collection").select("id").eq("id", insertedA?.id ?? "");
    record("anon cannot read user_collection at all", (anonRead?.length ?? 0) === 0);

    // --- Catalogue ---
    const { data: catalogueRead, error: catalogueReadErr } = await userA.client.from("cards").select("id").limit(1);
    record("authenticated can read cards", !catalogueReadErr && (catalogueRead?.length ?? 0) === 1);

    const { data: setsRead, error: setsReadErr } = await userA.client.from("sets").select("id").limit(1);
    record("authenticated can read sets", !setsReadErr && (setsRead?.length ?? 0) === 1);

    const { data: printsRead, error: printsReadErr } = await userA.client.from("card_prints").select("id").limit(1);
    record("authenticated can read card_prints", !printsReadErr && (printsRead?.length ?? 0) === 1);

    const { error: catalogueWriteErr } = await userA.client.from("cards").update({ name: "hacked" }).eq("id", anyCard.id);
    record("authenticated cannot modify the catalogue", !!catalogueWriteErr);

    const { data: anonCatalogue } = await anon.from("cards").select("id").limit(1);
    record("anon cannot read the catalogue (not explicitly authorized)", (anonCatalogue?.length ?? 0) === 0);

    const { error: serviceRoleWriteErr } = await admin.from("cards").update({ updated_at: new Date().toISOString() }).eq("id", anyCard.id);
    record("service_role can still write to the catalogue (sync job)", !serviceRoleWriteErr);

    // --- Internal tables ---
    const { data: syncStateRead } = await userA.client.from("sync_state").select("id").limit(1);
    record("authenticated cannot read sync_state", (syncStateRead?.length ?? 0) === 0);

    const { error: auditInsertErr } = await userA.client.from("audit_logs").insert({ user_id: userA.id, action: "test" });
    record("authenticated cannot insert audit_logs directly", !!auditInsertErr);

    const { error: serviceRoleSyncErr } = await admin.from("sync_state").select("id").limit(1);
    record("service_role can still read sync_state", !serviceRoleSyncErr);
  } finally {
    // Cleanup: delete anything the test users created, then the users themselves.
    await admin.from("user_collection").delete().in("user_id", [userA.id, userB.id]);
    await admin.auth.admin.deleteUser(userA.id);
    await admin.auth.admin.deleteUser(userB.id);
  }

  const failed = results.filter((r) => !r.pass);
  console.info(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length > 0) {
    console.error(`${failed.length} check(s) FAILED — do not consider the migration verified.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("test-rls script crashed:", err);
  process.exit(1);
});
