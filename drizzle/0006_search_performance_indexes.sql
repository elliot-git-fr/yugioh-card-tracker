-- Required for the trigram (contains-anywhere) search indexes below.
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "card_prints_set_name_idx" ON "card_prints" USING btree ("set_name");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cards_name_trgm_idx" ON "cards" USING gin (lower(public.immutable_unaccent("name")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cards_name_fr_trgm_idx" ON "cards" USING gin (lower(public.immutable_unaccent("name_fr")) gin_trgm_ops);