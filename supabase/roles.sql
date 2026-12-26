-- ACCOUNT ROLES: who may use the owner pages, and what they may see and do.
-- Run this whole file in Supabase > SQL Editor, AFTER schema.sql. Safe to run again.
--
--   admin  →  Settings (branches, accounts, Clear Data) + the dashboard of every branch
--   owner  →  the dashboard of every branch (with a branch picker)
--   branch →  the dashboard of ONE branch (its own reviews only)
--   (none) →  CAN'T SIGN IN at all (once the sign-in hook below is switched on), and can't read anything
--
-- The role (and a branch account's branch) is kept in the account's app_metadata, which only the database
-- can change: people can't give themselves a role from the website.
--
-- ── EVERYDAY USE: the Settings page ───────────────────────────────────────────────────────────────────
-- Once you are admin, add branches and create / remove their logins in the website's Settings page.
-- Creating logins there needs the small server function in supabase/functions/admin-accounts (see the
-- README, "Branches"). Everything below also works from the SQL Editor:
--
--      select public.set_user_role('you@example.com',     'admin');
--      select public.set_user_role('owner@example.com',   'owner');
--      select public.set_user_role('manager@example.com', 'branch', 'downtown');  -- the branch's code
--      select public.set_user_role('old@example.com',     null);                  -- no access
--
--   See everyone and their role:
--      select email, raw_app_meta_data ->> 'role' as role, raw_app_meta_data ->> 'branch_id' as branch
--      from auth.users order by email;
--
-- A role change applies the next time that person signs in. Someone who is signed in picks it up within
-- 15 minutes (when their session renews, with the JWT expiry at 900 seconds: README, set-up step 6); removing a
-- role signs them out at that point.
--
-- ── SET-UP ORDER (once per Supabase project) ──────────────────────────────────────────────────────────
-- 1. Run schema.sql, then this whole file.
-- 2. Create your own account (Authentication > Users > Add user > Create new user, tick Auto Confirm User)
--    and label it: select public.set_user_role('you@example.com', 'admin');
--    Do this BEFORE step 3, or the hook will refuse your own sign-in too.
-- 3. Switch on the sign-in hook: Authentication > Hooks (or Auth Hooks) > Add hook >
--    "Customize Access Token (JWT) Claims" > Postgres > schema public >
--    function custom_access_token_hook > Create / Enable.
--    From then on, an account without a role gets "This account has no access…" on the login page.
-- To switch it off again: same page, disable or delete the hook.
--
-- !! Accounts WITHOUT a role can't read reviews as soon as this file has run, even before step 3.


-- Only for a database without shops: the rules of a single shop would mix Rately's shops up (theirs: supabase/migrations/).
do $only$ begin
  if to_regclass('public.shops') is not null then
    raise exception 'This database has many shops. Run the files in supabase/migrations/ instead.';
  end if;
end $only$;

-- ── Who is signed in: their role ('admin', 'owner', 'branch' or '') and, for 'branch', their branch ──
create or replace function public.app_role() returns text
language sql stable set search_path = public as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
$$;

create or replace function public.app_branch() returns uuid
language sql stable set search_path = public as $$
  select nullif(auth.jwt() -> 'app_metadata' ->> 'branch_id', '')::uuid
$$;

-- May the signed-in account see this branch's reviews?
create or replace function public.can_see_branch(branch uuid) returns boolean
language sql stable set search_path = public as $$
  select public.app_role() in ('owner', 'admin')
      or (public.app_role() = 'branch' and branch = public.app_branch())
$$;


-- ── Label an account from the SQL Editor (examples at the top) ────────────────────────────────────────
drop function if exists public.set_user_role(text, text);
create or replace function public.set_user_role(user_email text, new_role text, branch_code text default null)
returns text
language plpgsql security definer set search_path = public, auth as $$
declare
  target_branch uuid;
  changed int;
begin
  if new_role is not null and new_role not in ('admin', 'owner', 'branch') then
    raise exception 'Role must be ''admin'', ''owner'', ''branch'' or null, not ''%''', new_role;
  end if;
  if new_role = 'branch' then
    select id into target_branch from public.branches where code = lower(btrim(branch_code));
    if target_branch is null then
      raise exception 'No branch with the code %. Its code is the part after ?branch= in its link.', branch_code;
    end if;
  end if;

  update auth.users
  set raw_app_meta_data = (coalesce(raw_app_meta_data, '{}'::jsonb) - 'role' - 'branch_id')
    || case
         when new_role is null then '{}'::jsonb
         when new_role = 'branch' then jsonb_build_object('role', 'branch', 'branch_id', target_branch)
         else jsonb_build_object('role', new_role)
       end
  where lower(email) = lower(btrim(user_email));

  get diagnostics changed = row_count;
  if changed = 0 then
    raise exception 'No account with the email %. Create it first in Authentication > Users.', user_email;
  end if;

  return format('%s → %s (applies at their next sign-in)', user_email,
                coalesce(new_role || coalesce(' of ' || branch_code, ''), 'no role'));
end;
$$;

-- only the SQL Editor (the database owner) may run it, never the website
revoke all on function public.set_user_role(text, text, text) from public, anon, authenticated;


-- ── Review rules by role ──────────────────────────────────────────────────────────────────────────────
-- (older versions of these files used other names: dropped so only these rules apply)
drop policy if exists "owner can read" on public.reviews;
drop policy if exists "owner can update" on public.reviews;
drop policy if exists "owner can delete" on public.reviews;
drop policy if exists "owner or admin can read" on public.reviews;
drop policy if exists "owner or admin can update" on public.reviews;
drop policy if exists "admin can delete" on public.reviews;
drop policy if exists "staff can read" on public.reviews;
drop policy if exists "staff can update" on public.reviews;

-- The rules read the account's role and branch once per query ((select …) is worked out once, before the rows),
-- not once for every review: counting 100,000 reviews went from about 0.9 s to well under 0.1 s. Same rule as
-- can_see_branch() above.

-- dashboard: see reviews (and live updates): owners and admins every branch, a branch account its own
create policy "staff can read" on public.reviews
  for select to authenticated using (
    (select public.app_role()) in ('owner', 'admin')
    or ((select public.app_role()) = 'branch' and branch_id = (select public.app_branch())));

-- dashboard: tick "contacted" in Follow-up (the only column it may change, see TABLE ACCESS in schema.sql)
create policy "staff can update" on public.reviews
  for update to authenticated
  using (
    (select public.app_role()) in ('owner', 'admin')
    or ((select public.app_role()) = 'branch' and branch_id = (select public.app_branch())))
  with check (
    (select public.app_role()) in ('owner', 'admin')
    or ((select public.app_role()) = 'branch' and branch_id = (select public.app_branch())));

-- Settings > Clear Data
create policy "admin can delete" on public.reviews
  for delete to authenticated using ((select public.app_role()) = 'admin');


-- ── Branch rules: everyone signed in sees the branches they may see; only admins add, edit or delete them ─
drop policy if exists "staff can read branches" on public.branches;
drop policy if exists "admin can add branches" on public.branches;
drop policy if exists "admin can edit branches" on public.branches;

create policy "staff can read branches" on public.branches
  for select to authenticated using (
    (select public.app_role()) in ('owner', 'admin')
    or ((select public.app_role()) = 'branch' and id = (select public.app_branch())));
create policy "admin can add branches" on public.branches
  for insert to authenticated with check (public.app_role() = 'admin' and not is_default);
create policy "admin can edit branches" on public.branches
  for update to authenticated
  using (public.app_role() = 'admin')
  with check (public.app_role() = 'admin');

-- Settings > Branches > DELETE BRANCH (admins): removes a branch for good, with every review filed under it.
-- Refused for the main (default) branch, and while a branch login still belongs to it (remove those first,
-- so nobody is left signed in to a branch that's gone). Returns how many reviews were deleted.
create or replace function public.admin_delete_branch(target uuid)
returns integer
language plpgsql security definer set search_path = public, auth as $$
declare
  branch_row public.branches%rowtype;
  login_count integer;
  deleted integer;
begin
  if public.app_role() <> 'admin' then
    raise exception 'Only admins can delete branches.' using errcode = '42501';
  end if;
  select * into branch_row from public.branches where id = target;
  if not found then
    raise exception 'This branch no longer exists.';
  end if;
  if branch_row.is_default then
    raise exception 'The main branch can''t be deleted.';
  end if;
  select count(*) into login_count from auth.users where raw_app_meta_data ->> 'branch_id' = target::text;
  if login_count > 0 then
    raise exception 'Remove this branch''s % first (on its card), then delete it.',
      case when login_count = 1 then 'login' else login_count || ' logins' end;
  end if;

  delete from public.reviews where branch_id = target;
  get diagnostics deleted = row_count;
  delete from public.branches where id = target;
  return deleted;
end;
$$;
revoke all on function public.admin_delete_branch(uuid) from public, anon;
grant execute on function public.admin_delete_branch(uuid) to authenticated;


-- ── Site settings: everyone reads (schema.sql); admins save all, owners only the rating and reviews pages' ─
-- (owners: Settings > Questions, Effects and Reviews page; not Data's "retention" or "ai_reports")
drop policy if exists "admin can add settings" on public.site_settings;
drop policy if exists "admin can change settings" on public.site_settings;
drop policy if exists "admin or owner can add settings" on public.site_settings;
drop policy if exists "admin or owner can change settings" on public.site_settings;

create policy "admin or owner can add settings" on public.site_settings
  for insert to authenticated
  with check ((select public.app_role()) = 'admin'
    or ((select public.app_role()) = 'owner' and key in ('questions', 'fields', 'effect', 'reviews_page')));
create policy "admin or owner can change settings" on public.site_settings
  for update to authenticated
  using ((select public.app_role()) = 'admin'
    or ((select public.app_role()) = 'owner' and key in ('questions', 'fields', 'effect', 'reviews_page')))
  with check ((select public.app_role()) = 'admin'
    or ((select public.app_role()) = 'owner' and key in ('questions', 'fields', 'effect', 'reviews_page')));


-- ── Settings > Questions: deleting an added question erases its ratings ─────────────────────────────────
-- (and its "What was wrong?" picks), so a question added later in the same spare column (q4, q5 in schema.sql)
-- starts clean. Admins always; owners only while nobody has rated it. Returns how many reviews changed.
create or replace function public.clear_question_ratings(question text)
returns int
language plpgsql security definer set search_path = public as $$
declare
  rated boolean;
  changed int;
begin
  if public.app_role() is null or public.app_role() not in ('admin', 'owner') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if question is null or question not in ('q4', 'q5') then
    raise exception 'only an added question (q4, q5) can be cleared';
  end if;
  execute format('select exists (select 1 from public.reviews where %I is not null)', question) into rated;
  if public.app_role() = 'owner' and rated then
    raise exception 'Only an admin can delete a question that customers have rated (it erases their ratings).';
  end if;
  execute format('update public.reviews set %1$I = null, reasons = nullif(reasons - %1$L, ''{}''::jsonb)
                  where %1$I is not null or reasons ? %1$L', question);
  get diagnostics changed = row_count;
  return changed;
end;
$$;
revoke all on function public.clear_question_ratings(text) from public, anon;
grant execute on function public.clear_question_ratings(text) to authenticated;

-- ── For the Settings page (admins only): list accounts, change an account's role ─────────────────────
-- Creating accounts, setting passwords and removing accounts need Supabase's secret key, so those run in
-- the server function (supabase/functions/admin-accounts), never in the browser.
create or replace function public.admin_list_accounts()
returns table (id uuid, email text, role text, branch_id uuid, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if public.app_role() <> 'admin' then
    raise exception 'Only admins can see the accounts.' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, coalesce(u.raw_app_meta_data ->> 'role', ''),
           nullif(u.raw_app_meta_data ->> 'branch_id', '')::uuid, u.created_at, u.last_sign_in_at
    from auth.users u
    order by u.email;
end;
$$;

create or replace function public.admin_set_account_role(account_id uuid, new_role text, new_branch_id uuid default null)
returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if public.app_role() <> 'admin' then
    raise exception 'Only admins can change roles.' using errcode = '42501';
  end if;
  if account_id = auth.uid() then
    raise exception 'You can''t change your own role here (so you can''t lock yourself out).';
  end if;
  if new_role is not null and new_role not in ('admin', 'owner', 'branch') then
    raise exception 'Unknown role %.', new_role;
  end if;
  if new_role = 'branch' and not exists (select 1 from public.branches where id = new_branch_id) then
    raise exception 'Pick the branch for this account.';
  end if;

  update auth.users
  set raw_app_meta_data = (coalesce(raw_app_meta_data, '{}'::jsonb) - 'role' - 'branch_id')
    || case
         when new_role is null then '{}'::jsonb
         when new_role = 'branch' then jsonb_build_object('role', 'branch', 'branch_id', new_branch_id)
         else jsonb_build_object('role', new_role)
       end
  where id = account_id;
  if not found then
    raise exception 'That account no longer exists.';
  end if;
end;
$$;

revoke all on function public.admin_list_accounts() from public, anon;
revoke all on function public.admin_set_account_role(uuid, text, uuid) from public, anon;
grant execute on function public.admin_list_accounts() to authenticated;
grant execute on function public.admin_set_account_role(uuid, text, uuid) to authenticated;


-- ── SIGN-IN HOOK: only accounts with a role may sign in ────────────────────────────────────────────
-- Supabase calls this every time it issues a session (sign-in, and each renewal, every 15 minutes).
-- It looks up the account's current role; without one (or a branch account without its branch) it
-- refuses, so the login page shows the message below and no session is created. Switch it on in
-- Authentication > Hooks (SET-UP ORDER, step 3).
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  account_role text;
  account_branch text;
begin
  select u.raw_app_meta_data ->> 'role', u.raw_app_meta_data ->> 'branch_id'
  into account_role, account_branch
  from auth.users u
  where u.id = (event ->> 'user_id')::uuid;

  if account_role in ('admin', 'owner') or (account_role = 'branch' and account_branch is not null) then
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
