import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./index";

/**
 * The Postgres connection behind `db` authenticates with a privileged role
 * (Supabase's pooled connection string) that bypasses RLS by default — RLS
 * alone would NOT protect queries made through Drizzle. This runs the
 * callback inside a transaction that switches to the `authenticated` role
 * and stamps the same JWT claim Supabase's PostgREST layer would set, so
 * `auth.uid()` resolves correctly and every RLS policy is actually enforced
 * for Drizzle queries too — not just for direct Supabase-js/PostgREST calls.
 *
 * Always pass the user id from a server-verified session
 * (`supabase.auth.getUser()`), never from client input.
 */
export async function withUserRLS<T>(
  userId: string,
  fn: (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    const claims = JSON.stringify({ sub: userId, role: "authenticated" });
    await tx.execute(sql`select set_config('request.jwt.claims', ${claims}, true)`);
    await tx.execute(sql`set local role authenticated`);
    return fn(tx);
  });
}
