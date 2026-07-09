-- Row Level Security: every table has RLS enabled, no exceptions.
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "cards" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "card_prints" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_collection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_cards" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "price_snapshots" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "market_watch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sync_state" ENABLE ROW LEVEL SECURITY;

-- profiles: a user can read/update only their own row. No client insert
-- policy — rows are created by the handle_new_user trigger below (runs as
-- SECURITY DEFINER, bypasses RLS). No client delete policy — deletion
-- cascades from auth.users when the account is removed via the service role.
CREATE POLICY "profiles_select_own" ON "profiles"
  FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "profiles_update_own" ON "profiles"
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Global reference data (synced from YGOPRODeck): readable by any
-- authenticated user. No insert/update/delete policy exists for
-- anon/authenticated on purpose — only the service role (used by the sync
-- job, which bypasses RLS entirely) can write to these tables.
CREATE POLICY "cards_select_authenticated" ON "cards"
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "card_prints_select_authenticated" ON "card_prints"
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "sets_select_authenticated" ON "sets"
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "products_select_authenticated" ON "products"
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "product_cards_select_authenticated" ON "product_cards"
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "price_snapshots_select_authenticated" ON "price_snapshots"
  FOR SELECT TO authenticated USING (true);

-- User-owned data: full CRUD restricted to the owning user.
CREATE POLICY "user_collection_select_own" ON "user_collection"
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "user_collection_insert_own" ON "user_collection"
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "user_collection_update_own" ON "user_collection"
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "user_collection_delete_own" ON "user_collection"
  FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "user_products_select_own" ON "user_products"
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "user_products_insert_own" ON "user_products"
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "user_products_update_own" ON "user_products"
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "user_products_delete_own" ON "user_products"
  FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "market_watch_select_own" ON "market_watch"
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "market_watch_insert_own" ON "market_watch"
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "market_watch_update_own" ON "market_watch"
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "market_watch_delete_own" ON "market_watch"
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- audit_logs: read-only for the owning user, never writable by client
-- roles — inserted exclusively by server code via the service role so a
-- user can never tamper with their own audit trail.
CREATE POLICY "audit_logs_select_own" ON "audit_logs"
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- sync_state: intentionally has zero policies for anon/authenticated —
-- with RLS enabled and no matching policy, access is denied by default.
-- Only the service role (which bypasses RLS) can read/write it.

-- Auto-provision a profile row whenever Supabase Auth creates a user.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
