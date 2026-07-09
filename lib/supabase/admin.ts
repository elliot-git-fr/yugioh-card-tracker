import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role client — bypasses RLS entirely. NEVER import this from
 * client components or expose SUPABASE_SERVICE_ROLE_KEY to the browser.
 * Reserved for: the YGOPRODeck sync job, audit log writes, and account
 * deletion (auth.admin.deleteUser).
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
