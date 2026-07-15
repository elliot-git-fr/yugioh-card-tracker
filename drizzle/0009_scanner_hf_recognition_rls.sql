-- Row Level Security for user_integrations: same "own rows only" pattern as
-- user_collection/user_products/market_watch (see 0001_enable_rls_policies.sql).
ALTER TABLE "user_integrations" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_integrations_select_own" ON "user_integrations"
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "user_integrations_insert_own" ON "user_integrations"
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "user_integrations_update_own" ON "user_integrations"
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "user_integrations_delete_own" ON "user_integrations"
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Column-level lockdown, in addition to row-level security: Supabase grants
-- table-wide SELECT on all public tables to `authenticated` by default
-- (RLS is normally the only gate). For this table specifically, we also
-- revoke that table-wide grant and re-grant SELECT only on the columns the
-- UI is allowed to read. encrypted_secret / secret_iv / secret_auth_tag are
-- deliberately excluded from the re-grant — the `authenticated` role (used
-- by this app's withUserRLS() helper and by Supabase/PostgREST) can never
-- select them, even for the owning user's own row. Only the service-role
-- connection (used directly, never through withUserRLS, by the integration
-- server actions in lib/actions/integrations.ts — always manually scoped
-- with `WHERE user_id = <server-verified user>`) can read the encrypted
-- columns, to decrypt the token for a Hugging Face call.
REVOKE SELECT ON "user_integrations" FROM authenticated;
GRANT SELECT (id, user_id, provider, secret_last_four, created_at, updated_at, last_validated_at)
  ON "user_integrations" TO authenticated;
