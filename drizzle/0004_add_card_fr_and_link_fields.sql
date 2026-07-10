-- Required for accent-insensitive catalogue search (unaccent() below).
CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
-- unaccent() is STABLE, not IMMUTABLE, so Postgres refuses it directly in an
-- index expression. This wrapper re-declares it IMMUTABLE — the standard,
-- widely-used workaround (the unaccent dictionary doesn't change at
-- runtime in practice). `SET search_path = public` + schema-qualifying the
-- inner call are both required: without them, CREATE INDEX fails to
-- resolve `unaccent(text)` even though the same call works fine outside of
-- an index expression (verified against Supabase Postgres).
CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
SET search_path = public
AS $$
  SELECT public.unaccent($1)
$$;
--> statement-breakpoint
ALTER TABLE "cards" ADD COLUMN IF NOT EXISTS "name_fr" text;--> statement-breakpoint
ALTER TABLE "cards" ADD COLUMN IF NOT EXISTS "description_fr" text;--> statement-breakpoint
ALTER TABLE "cards" ADD COLUMN IF NOT EXISTS "link_val" integer;--> statement-breakpoint
ALTER TABLE "cards" ADD COLUMN IF NOT EXISTS "link_markers" text[];--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cards_name_unaccent_idx" ON "cards" USING btree (lower(public.immutable_unaccent("name")));--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cards_name_fr_unaccent_idx" ON "cards" USING btree (lower(public.immutable_unaccent("name_fr")));
