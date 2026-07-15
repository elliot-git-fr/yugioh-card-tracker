-- NOT APPLIED. Prepared separately from 0010/0011/0012 — review and
-- approve independently before running.
--
-- Audit: 0010 already revoked INSERT/UPDATE/DELETE on the catalogue/system
-- tables and locked anon out entirely, but left TRUNCATE, REFERENCES and
-- TRIGGER in place for `authenticated` (Supabase's default grants include
-- them, and 0010 didn't touch them). None of these three are exercised by
-- any application code path:
--   - TRUNCATE is never called anywhere in this app, and critically is
--     NOT filtered by RLS at all in Postgres (a TRUNCATE bypasses row
--     policies entirely) — leaving it granted is a real residual gap.
--   - REFERENCES is only needed to CREATE a new foreign key constraint
--     referencing the table — a schema/DDL operation this app's runtime
--     code never performs.
--   - TRIGGER is only needed to CREATE a trigger on the table — likewise
--     never done at runtime.
-- Revoking all three is safe for every table below, catalogue/system and
-- user-owned alike, because the app only ever does plain
-- SELECT/INSERT/UPDATE/DELETE through Drizzle — confirmed by the Phase 1
-- code audit (lib/actions/**, lib/queries/**) — never DDL.
--
-- No SELECT/INSERT/UPDATE/DELETE grant is touched here — those remain
-- exactly as 0010 left them (full CRUD for `authenticated` on its own
-- user-owned tables, SELECT-only on the catalogue, nothing on sync_state,
-- SELECT-only on audit_logs).

revoke truncate, references, trigger
on "cards", "sets", "card_prints", "products", "product_cards",
   "price_snapshots", "sync_state", "audit_logs"
from anon, authenticated;

-- Private, user-owned tables: same reasoning applies — TRUNCATE/
-- REFERENCES/TRIGGER are never used by withUserRLS-scoped app code
-- (lib/actions/collection.ts, lib/actions/settings.ts, lib/actions/
-- scanner.ts), only plain row-level SELECT/INSERT/UPDATE/DELETE, which
-- are left untouched.
revoke truncate, references, trigger
on "profiles", "user_collection", "user_products", "market_watch"
from anon, authenticated;
