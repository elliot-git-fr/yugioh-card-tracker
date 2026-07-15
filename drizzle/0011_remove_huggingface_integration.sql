-- Removes the Hugging Face integration entirely. Destructive, but scoped
-- only to Hugging Face data: user_integrations held nothing except
-- encrypted Hugging Face tokens (single "provider" value ever written:
-- "huggingface" — see lib/actions/integrations.ts, now deleted). No other
-- integration or user data lives in this table.
--
-- Idempotent: safe to run whether or not 0008/0009 (which created this
-- table) were ever actually applied.
drop table if exists "user_integrations" cascade;

alter table "profiles" drop column if exists "card_recognition_provider";
