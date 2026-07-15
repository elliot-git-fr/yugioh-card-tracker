-- NOT APPLIED. Prepared separately from 0010/0011 per explicit request —
-- review and approve independently before running.
--
-- Audit finding: no trigger exists on auth.users today, and no application
-- code path (lib/actions/auth.ts's registerAction, or anywhere else)
-- inserts into public.profiles. The single existing profiles row was not
-- created by any mechanism found in this codebase or the live database —
-- most likely inserted manually during initial development. Concretely,
-- every NEW registration today ends with a Supabase Auth user but NO
-- matching profiles row, which then makes
-- updateLocaleAction/updatePreferredCardLanguageAction (lib/actions/
-- settings.ts) silently affect zero rows — the user's preference changes
-- appear to succeed but never persist, since their profiles row doesn't
-- exist to UPDATE.
--
-- This restores the standard Supabase pattern (originally described, but
-- never actually shipped, in 0001_enable_rls_policies.sql's own trigger):
-- auto-provision a profiles row whenever Supabase Auth creates a user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Postgres grants EXECUTE to PUBLIC by default on every new function.
-- This function is only ever meant to run as a trigger reaction to an
-- INSERT on auth.users — firing a trigger does not require the invoking
-- role to hold EXECUTE on the trigger function, so revoking it doesn't
-- affect the trigger at all, only direct ad-hoc calls like `select
-- public.handle_new_user()` from a client role.
--
-- Revoking from PUBLIC alone is not enough on this project: Supabase's
-- ALTER DEFAULT PRIVILEGES config grants EXECUTE directly to anon and
-- authenticated on every new function (independent of PUBLIC), confirmed
-- live via information_schema.role_routine_grants after applying this
-- migration — so anon/authenticated must be revoked explicitly too.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- One-time backfill: create a profiles row for any existing auth.users
-- that doesn't already have one (idempotent — safe to run even if some
-- users already have a profile).
insert into public.profiles (id, email)
select u.id, u.email
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;
