-- ACCOUNT ROLES: who may use the owner pages, and what they may do.
-- Run this whole file once in Supabase > SQL Editor, AFTER schema.sql. Safe to run again.
--
--   admin  →  Settings page (Clear Data, …) + the dashboard
--   owner  →  the dashboard only
--   (none) →  CAN'T SIGN IN at all (once the sign-in hook below is switched on), and can't read anything
--
-- The role is kept in the account's app_metadata, which only the database / SQL Editor can change
-- (people can't give themselves a role from the website).
--
-- ── HOW TO LABEL ACCOUNTS (after running this file once) ───────────────────────────────────────────
-- 1. Create the account: Authentication > Users > Add user > Create new user (tick Auto Confirm User).
-- 2. In SQL Editor, run one line per account:
--
--      select public.set_user_role('you@example.com',   'admin');
--      select public.set_user_role('owner@example.com', 'owner');
--      select public.set_user_role('old@example.com',   null);     -- remove the role (no access)
--
-- 3. See everyone and their role:
--
--      select email, raw_app_meta_data ->> 'role' as role, last_sign_in_at
--      from auth.users order by email;
--
-- A role change applies the next time that person signs in. Someone who is signed in picks it up within
-- about an hour (when their session renews); removing a role signs them out at that point.
--
-- ── SET-UP ORDER (once per Supabase project) ──────────────────────────────────────────────────────────
-- 1. Run this whole file.
-- 2. Label your own account 'admin' and the shop owner's 'owner' (step 2 above). Do this BEFORE step 3,
--    or the hook will refuse your own sign-in too.
-- 3. Switch on the sign-in hook: Authentication > Hooks (or Auth Hooks) > Add hook >
--    "Customize Access Token (JWT) Claims" > Postgres > schema public >
--    function custom_access_token_hook > Create / Enable.
--    From then on, an account without a role gets "This account has no access…" on the login page.
-- To switch it off again: same page, disable or delete the hook.
--
-- !! Accounts WITHOUT a role can't read reviews as soon as this file has run, even before step 3.


-- ── The role of whoever is signed in ('admin', 'owner' or '') ─────────────────────────────────────────
create or replace function public.app_role() returns text
language sql stable set search_path = public as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
$$;


-- ── Label an account: select public.set_user_role('email', 'admin' | 'owner' | null) ─────────────────
create or replace function public.set_user_role(user_email text, new_role text)
returns text
language plpgsql security definer set search_path = public, auth as $$
declare
  changed int;
begin
  if new_role is not null and new_role not in ('admin', 'owner') then
    raise exception 'Role must be ''admin'', ''owner'' or null, not ''%''', new_role;
  end if;

  update auth.users
  set raw_app_meta_data = case
    when new_role is null then coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
    else coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', new_role)
  end
  where lower(email) = lower(trim(user_email));

  get diagnostics changed = row_count;
  if changed = 0 then
    raise exception 'No account with the email %. Create it first in Authentication > Users.', user_email;
  end if;

  return format('%s → %s (applies at their next sign-in)', user_email, coalesce(new_role, 'no role'));
end;
$$;

-- only the SQL Editor (the database owner) may label accounts, never the website
revoke all on function public.set_user_role(text, text) from public, anon, authenticated;


-- ── Review rules by role (replace the "any signed-in account" rules from schema.sql) ───────────────
drop policy if exists "owner can read" on public.reviews;
drop policy if exists "owner can update" on public.reviews;
drop policy if exists "owner can delete" on public.reviews;
drop policy if exists "owner or admin can read" on public.reviews;
drop policy if exists "owner or admin can update" on public.reviews;
drop policy if exists "admin can delete" on public.reviews;

-- dashboard: see reviews (and live updates)
create policy "owner or admin can read" on public.reviews
  for select to authenticated using (public.app_role() in ('owner', 'admin'));

-- dashboard: tick "contacted" in Follow-up
create policy "owner or admin can update" on public.reviews
  for update to authenticated
  using (public.app_role() in ('owner', 'admin'))
  with check (public.app_role() in ('owner', 'admin'));

-- Settings > Clear Data
create policy "admin can delete" on public.reviews
  for delete to authenticated using (public.app_role() = 'admin');


-- ── SIGN-IN HOOK: only accounts with a role may sign in ────────────────────────────────────────────
-- Supabase calls this every time it issues a session (sign-in, and each renewal about once an hour).
-- It looks up the account's current role; without 'admin' or 'owner' it refuses, so the login page shows
-- the message below and no session is created. Switch it on in Authentication > Hooks (SET-UP ORDER, step 3).
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  account_role text;
begin
  select u.raw_app_meta_data ->> 'role' into account_role
  from auth.users u
  where u.id = (event ->> 'user_id')::uuid;

  if account_role in ('admin', 'owner') then
    return event;  -- allowed: the session is created as usual
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'This account has no access. Ask the administrator to give it a role.'
    )
  );
end;
$$;

-- only Supabase's sign-in service may run the hook (it already owns auth.users, so it can read roles)
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
