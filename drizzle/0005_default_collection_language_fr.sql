-- Only the column default actually changes here. drizzle-kit generate also
-- wanted to drop+recreate the two unaccent indexes from migration 0004
-- (it can't diff raw `sql` expression indexes reliably) — omitted since
-- their definition is unchanged and a needless rebuild isn't worth it.
ALTER TABLE "user_collection" ALTER COLUMN "language" SET DEFAULT 'fr';
