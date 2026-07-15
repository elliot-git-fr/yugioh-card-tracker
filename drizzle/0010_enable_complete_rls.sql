-- Security migration: re-asserts Row Level Security on the 12 tables the
-- Supabase Security Advisor flagged as rls_disabled_in_public. Idempotent —
-- safe to run whether or not migration 0001 was ever actually applied to
-- this database (ENABLE ROW LEVEL SECURITY is idempotent on its own; every
-- policy is dropped with IF EXISTS before being recreated).
--
-- Audit summary (see the conversation's Phase 1 report for the full
-- per-file breakdown): this app's own server code reaches Postgres two
-- ways —
--   1. The pooled DATABASE_URL connection (lib/db/index.ts), which
--      authenticates as the `postgres` role (table owner) and bypasses RLS
--      entirely regardless of any policy here. Most reads and 100% of the
--      YGOPRODeck sync job's writes go through this path, so none of them
--      are affected by this migration.
--   2. withUserRLS() (lib/db/with-rls.ts), which SET LOCAL ROLEs to
--      `authenticated` for the duration of one transaction — this is the
--      only path actually subject to the policies below, and every one of
--      its call sites was audited to already scope by the calling user's
--      own id.
-- The real gap this migration closes is Supabase's auto-generated
-- PostgREST/GraphQL/Realtime API, which authenticates directly as `anon`/
-- `authenticated` from a client-held JWT — with RLS disabled, that API
-- would let anyone with a valid session (or the public anon key) read or
-- write any row in any of these 12 tables directly, bypassing this app
-- entirely. That is what the Advisor alert means in practice.

-- ============================================================
-- 0. Baseline grants: anon has no legitimate use for any of these tables
--    anywhere in this app (no public route reads the catalogue or any user
--    data before login — confirmed by audit). Revoking first means every
--    policy below is a deliberate re-opening, not a leftover default.
-- ============================================================
revoke all on "profiles", "cards", "sets", "card_prints", "user_collection",
  "user_products", "products", "product_cards", "price_snapshots",
  "market_watch", "audit_logs", "sync_state"
from anon;

-- Catalogue tables: authenticated may only ever read. All writes happen
-- exclusively via the sync job's privileged pooled connection (bypasses
-- grants entirely as table owner) — authenticated must never get write
-- grants here regardless of what policies exist.
revoke insert, update, delete on "cards", "sets", "card_prints", "products",
  "product_cards", "price_snapshots"
from authenticated;

-- sync_state is purely internal to the sync job — authenticated gets
-- nothing at all, not even SELECT.
revoke all on "sync_state" from authenticated;

-- audit_logs is written exclusively by server code over the privileged
-- connection (see lib/audit.ts) — authenticated may read its own rows
-- (policy below) but must never insert/update/delete directly.
revoke insert, update, delete on "audit_logs" from authenticated;

-- ============================================================
-- 1. profiles — owner is the row itself (id references auth.users.id).
-- ============================================================
alter table "profiles" enable row level security;

drop policy if exists "profiles_select_own" on "profiles";
create policy "profiles_select_own"
on "profiles" for select
to authenticated
using ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on "profiles";
create policy "profiles_update_own"
on "profiles" for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- No insert policy: rows are created by the handle_new_user trigger
-- (SECURITY DEFINER, bypasses RLS). No delete policy: rows cascade from
-- auth.users deletion, performed via the service role.

-- ============================================================
-- 2. Catalogue tables — global reference data, read-only for authenticated,
--    no anon access (no public browsing path exists in this app today).
-- ============================================================
alter table "cards" enable row level security;
drop policy if exists "cards_select_authenticated" on "cards";
create policy "cards_select_authenticated"
on "cards" for select
to authenticated
using (true);

alter table "sets" enable row level security;
drop policy if exists "sets_select_authenticated" on "sets";
create policy "sets_select_authenticated"
on "sets" for select
to authenticated
using (true);

alter table "card_prints" enable row level security;
drop policy if exists "card_prints_select_authenticated" on "card_prints";
create policy "card_prints_select_authenticated"
on "card_prints" for select
to authenticated
using (true);

alter table "products" enable row level security;
drop policy if exists "products_select_authenticated" on "products";
create policy "products_select_authenticated"
on "products" for select
to authenticated
using (true);

alter table "product_cards" enable row level security;
drop policy if exists "product_cards_select_authenticated" on "product_cards";
create policy "product_cards_select_authenticated"
on "product_cards" for select
to authenticated
using (true);

alter table "price_snapshots" enable row level security;
drop policy if exists "price_snapshots_select_authenticated" on "price_snapshots";
create policy "price_snapshots_select_authenticated"
on "price_snapshots" for select
to authenticated
using (true);

-- ============================================================
-- 3. User-owned tables — full CRUD restricted to the owning user.
-- ============================================================
alter table "user_collection" enable row level security;

drop policy if exists "user_collection_select_own" on "user_collection";
create policy "user_collection_select_own"
on "user_collection" for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "user_collection_insert_own" on "user_collection";
create policy "user_collection_insert_own"
on "user_collection" for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "user_collection_update_own" on "user_collection";
create policy "user_collection_update_own"
on "user_collection" for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "user_collection_delete_own" on "user_collection";
create policy "user_collection_delete_own"
on "user_collection" for delete
to authenticated
using ((select auth.uid()) = user_id);

alter table "user_products" enable row level security;

drop policy if exists "user_products_select_own" on "user_products";
create policy "user_products_select_own"
on "user_products" for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "user_products_insert_own" on "user_products";
create policy "user_products_insert_own"
on "user_products" for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "user_products_update_own" on "user_products";
create policy "user_products_update_own"
on "user_products" for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "user_products_delete_own" on "user_products";
create policy "user_products_delete_own"
on "user_products" for delete
to authenticated
using ((select auth.uid()) = user_id);

alter table "market_watch" enable row level security;

drop policy if exists "market_watch_select_own" on "market_watch";
create policy "market_watch_select_own"
on "market_watch" for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "market_watch_insert_own" on "market_watch";
create policy "market_watch_insert_own"
on "market_watch" for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "market_watch_update_own" on "market_watch";
create policy "market_watch_update_own"
on "market_watch" for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "market_watch_delete_own" on "market_watch";
create policy "market_watch_delete_own"
on "market_watch" for delete
to authenticated
using ((select auth.uid()) = user_id);

-- ============================================================
-- 4. audit_logs — read-only for the owning user, never writable by any
--    client-facing role (see the REVOKE above; writes go through the
--    server's privileged connection, which bypasses this entirely).
-- ============================================================
alter table "audit_logs" enable row level security;

drop policy if exists "audit_logs_select_own" on "audit_logs";
create policy "audit_logs_select_own"
on "audit_logs" for select
to authenticated
using ((select auth.uid()) = user_id);

-- ============================================================
-- 5. sync_state — strictly internal. RLS enabled, zero policies for
--    anon/authenticated (see the REVOKE above): with RLS on and no
--    matching policy, access is denied by default for both roles. Only
--    the server's privileged connection (table owner, bypasses RLS) can
--    read/write it.
-- ============================================================
alter table "sync_state" enable row level security;
