-- RATELY 001: MANY SHOPS IN ONE DATABASE
-- Turns a single-shop database (schema.sql, roles.sql, dashboard.sql) into Rately's: a shops table, every branch,
-- review and setting belonging to one shop, and rules so each shop sees only its own. The reviews already in the
-- database become shop #1 ("blend" below). One transaction: if any step fails, nothing changes. Safe to run again.
--
-- Roles after this file (kept in each account's app_metadata, which only the database can change):
--   superadmin → Rately itself: every shop, one at a time (the shop the request names, see app_shop());
--                only with 2-step sign-in (the session's "aal2")
--   owner      → every branch of their shop (Settings: questions, effects, reviews page)
--   branch     → one branch of their shop
-- Accounts that were "admin" become owners of shop #1; make yourself super admin once in the SQL Editor:
--   select public.set_user_role('you@example.com', 'superadmin');
--
-- Then 002 (AI reports) and 003 (Telegram alerts), which replace supabase/ai-reports.sql and supabase/telegram.sql,
-- and 004 (the super admin site).

begin;

-- ════ SHOPS ═══════════════════════════════════════════════════════════════════════════════════════════
--   slug          the shop's address: <slug>.rately.com (letters, digits, dashes; Rately's own names are reserved)
--   status        setup (being prepared, takes no ratings) | active | suspended (rating page and sign-in paused)
--   business_type the question template it started from
--   paid_until    the last day paid (payments are recorded by hand in super admin)
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text not null unique check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 40
    and slug not in ('www', 'admin', 'app', 'api', 'mail', 'demo', 'staging', 'rately', 'status', 'help')),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  business_type text not null default 'coffee' check (business_type in ('coffee', 'restaurant', 'bakery', 'retail', 'other')),
  status text not null default 'setup' check (status in ('setup', 'active', 'suspended')),
  paid_until date,
  country_code text not null default '961' check (country_code ~ '^[0-9]{1,4}$'),
  time_zone text not null default 'Asia/Beirut' check (timezone(time_zone, '2000-01-01 00:00+00'::timestamptz) is not null),
  notes text check (char_length(notes) <= 2000)
);
alter table public.shops enable row level security;

-- shop #1: the shop whose reviews are already here
insert into public.shops (slug, name, business_type, status)
select 'blend', 'BLEND', 'coffee', 'active'
where not exists (select 1 from public.shops);


-- ════ WHO IS ASKING ═══════════════════════════════════════════════════════════════════════════════════
create or replace function public.app_role() returns text
language sql stable set search_path = public as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
$$;

-- super admin, signed in with the 6-digit code too (a password alone is not enough)
create or replace function public.is_superadmin() returns boolean
language sql stable set search_path = public as $$
  select public.app_role() = 'superadmin' and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;

-- The shop this request is about. Owners and branches: their own (from the sign-in, can't be changed).
-- Super admin: the shop the site sends in the x-rately-shop header (the shop's address it is opened on), so it
-- works in one shop at a time; no header = no shop, and the shop tables show nothing.
create or replace function public.app_shop() returns uuid
language sql stable set search_path = public as $$
  select case
    when public.is_superadmin() then (
      select h::uuid from (
        select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb ->> 'x-rately-shop' as h
      ) x where h ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
    when public.app_role() in ('owner', 'branch') then nullif(auth.jwt() -> 'app_metadata' ->> 'shop_id', '')::uuid
  end
$$;

create or replace function public.app_branch() returns uuid
language sql stable set search_path = public as $$
  select nullif(auth.jwt() -> 'app_metadata' ->> 'branch_id', '')::uuid
$$;


-- ════ EVERY TABLE BELONGS TO A SHOP ═══════════════════════════════════════════════════════════════════
-- branches: the link name is unique within a shop (two shops may both have "downtown"), one main branch per shop
alter table public.branches add column if not exists shop_id uuid references public.shops (id) on delete cascade;
update public.branches set shop_id = (select id from public.shops where slug = 'blend') where shop_id is null;
alter table public.branches alter column shop_id set not null;
alter table public.branches drop constraint if exists branches_code_key;
create unique index if not exists branches_shop_code on public.branches (shop_id, code);
drop index if exists public.branches_one_default;
create unique index if not exists branches_shop_default on public.branches (shop_id) where is_default;

-- reviews: shop_id is set by the database from the branch (check_review_limits below), never by the customer
alter table public.reviews add column if not exists shop_id uuid references public.shops (id) on delete cascade;
update public.reviews r set shop_id = b.shop_id from public.branches b where b.id = r.branch_id and r.shop_id is null;
alter table public.reviews alter column shop_id set not null;
create index if not exists reviews_shop_recent_idx on public.reviews (shop_id, created_at desc);
drop index if exists public.reviews_contacts_idx;
create index if not exists reviews_shop_contacts_idx on public.reviews (shop_id, created_at desc)
  where contact_phone is not null and contact_phone <> '';

-- settings: one row per shop and key
alter table public.site_settings add column if not exists shop_id uuid references public.shops (id) on delete cascade;
update public.site_settings set shop_id = (select id from public.shops where slug = 'blend') where shop_id is null;
alter table public.site_settings alter column shop_id set not null;
do $$
begin
  if not exists (
    select 1 from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
    where c.conrelid = 'public.site_settings'::regclass and c.contype = 'p' and a.attname = 'shop_id') then
    alter table public.site_settings drop constraint if exists site_settings_pkey;
    alter table public.site_settings add primary key (shop_id, key);
  end if;
end;
$$;

-- the nightly clean-up's log: one line per shop and night
alter table public.review_cleanups add column if not exists shop_id uuid references public.shops (id) on delete cascade;

-- May the signed-in account see this branch's reviews? (super admin and owners: every branch of the shop)
create or replace function public.can_see_branch(branch uuid) returns boolean
language sql stable set search_path = public as $$
  select exists (
    select 1 from public.branches b
    where b.id = branch and b.shop_id = public.app_shop()
      and (public.app_role() in ('superadmin', 'owner') or b.id = public.app_branch()))
$$;

grant select, insert, update on public.shops to authenticated;
revoke all on public.shops from anon;
revoke delete, truncate, references, trigger on public.shops from authenticated;
grant select on public.shops to service_role;


-- ════ RULES ═══════════════════════════════════════════════════════════════════════════════════════════
-- Each rule reads who is asking once per query ((select …)), not once per row.

-- shops: super admin sees and edits them (in the shop it is working in; the list comes from superadmin_shops());
-- owners and branches see their own shop's row
drop policy if exists "shop staff read their shop" on public.shops;
drop policy if exists "super admin edits shops" on public.shops;
drop policy if exists "super admin adds shops" on public.shops;
create policy "shop staff read their shop" on public.shops
  for select to authenticated using (id = (select public.app_shop()));
create policy "super admin edits shops" on public.shops
  for update to authenticated
  using ((select public.is_superadmin()) and id = (select public.app_shop()))
  with check ((select public.is_superadmin()));
create policy "super admin adds shops" on public.shops
  for insert to authenticated with check ((select public.is_superadmin()));

-- reviews
drop policy if exists "staff can read" on public.reviews;
drop policy if exists "staff can update" on public.reviews;
drop policy if exists "admin can delete" on public.reviews;
drop policy if exists "shop staff read reviews" on public.reviews;
drop policy if exists "shop staff mark contacted" on public.reviews;
drop policy if exists "super admin deletes reviews" on public.reviews;
create policy "shop staff read reviews" on public.reviews
  for select to authenticated using (
    shop_id = (select public.app_shop())
    and ((select public.app_role()) in ('superadmin', 'owner') or branch_id = (select public.app_branch())));
create policy "shop staff mark contacted" on public.reviews
  for update to authenticated
  using (
    shop_id = (select public.app_shop())
    and ((select public.app_role()) in ('superadmin', 'owner') or branch_id = (select public.app_branch())))
  with check (shop_id = (select public.app_shop()));
create policy "super admin deletes reviews" on public.reviews
  for delete to authenticated using ((select public.is_superadmin()) and shop_id = (select public.app_shop()));

-- branches: staff see their shop's (a branch login its own); only super admin adds or changes them
drop policy if exists "staff can read branches" on public.branches;
drop policy if exists "admin can add branches" on public.branches;
drop policy if exists "admin can edit branches" on public.branches;
drop policy if exists "shop staff read branches" on public.branches;
drop policy if exists "super admin adds branches" on public.branches;
drop policy if exists "super admin edits branches" on public.branches;
create policy "shop staff read branches" on public.branches
  for select to authenticated using (
    shop_id = (select public.app_shop())
    and ((select public.app_role()) in ('superadmin', 'owner') or id = (select public.app_branch())));
create policy "super admin adds branches" on public.branches
  for insert to authenticated
  with check ((select public.is_superadmin()) and shop_id = (select public.app_shop()) and not is_default);
create policy "super admin edits branches" on public.branches
  for update to authenticated
  using ((select public.is_superadmin()) and shop_id = (select public.app_shop()))
  with check (shop_id = (select public.app_shop()));

-- settings: staff read their shop's (the rating and reviews pages get theirs from shop_for_site()); super admin saves
-- any, owners only the rating and reviews pages' (Settings > Questions, Effects, Reviews page), each in their own shop
drop policy if exists "anyone can read settings" on public.site_settings;
drop policy if exists "shop staff read settings" on public.site_settings;
create policy "shop staff read settings" on public.site_settings
  for select to authenticated using (shop_id = (select public.app_shop()));
revoke select on public.site_settings from anon;
drop policy if exists "admin or owner can add settings" on public.site_settings;
drop policy if exists "admin or owner can change settings" on public.site_settings;
drop policy if exists "shop staff add settings" on public.site_settings;
drop policy if exists "shop staff change settings" on public.site_settings;
create policy "shop staff add settings" on public.site_settings
  for insert to authenticated
  with check (shop_id = (select public.app_shop()) and ((select public.is_superadmin())
    or ((select public.app_role()) = 'owner' and key in ('questions', 'fields', 'effect', 'reviews_page'))));
create policy "shop staff change settings" on public.site_settings
  for update to authenticated
  using (shop_id = (select public.app_shop()) and ((select public.is_superadmin())
    or ((select public.app_role()) = 'owner' and key in ('questions', 'fields', 'effect', 'reviews_page'))))
  with check (shop_id = (select public.app_shop()));


-- ════ ACCOUNTS ════════════════════════════════════════════════════════════════════════════════════════
-- Label an account from the SQL Editor:
--   select public.set_user_role('you@example.com',     'superadmin');
--   select public.set_user_role('owner@example.com',   'owner',  'blend');
--   select public.set_user_role('manager@example.com', 'branch', 'blend', 'downtown');
--   select public.set_user_role('old@example.com',     null);
drop function if exists public.set_user_role(text, text, text);
create or replace function public.set_user_role(user_email text, new_role text, shop_slug text default null,
                                                branch_code text default null)
returns text
language plpgsql security definer set search_path = public, auth as $$
declare
  target_shop uuid;
  target_branch uuid;
  changed int;
begin
  if new_role is not null and new_role not in ('superadmin', 'owner', 'branch') then
    raise exception 'Role must be ''superadmin'', ''owner'', ''branch'' or null, not ''%''', new_role;
  end if;
  if new_role in ('owner', 'branch') then
    select id into target_shop from public.shops where slug = lower(btrim(shop_slug));
    if target_shop is null then
      raise exception 'No shop with the address %.', shop_slug;
    end if;
  end if;
  if new_role = 'branch' then
    select id into target_branch from public.branches where shop_id = target_shop and code = lower(btrim(branch_code));
    if target_branch is null then
      raise exception 'Shop % has no branch with the code %.', shop_slug, branch_code;
    end if;
  end if;

  update auth.users
  set raw_app_meta_data = (coalesce(raw_app_meta_data, '{}'::jsonb) - 'role' - 'shop_id' - 'branch_id')
    || case
         when new_role is null then '{}'::jsonb
         when new_role = 'superadmin' then jsonb_build_object('role', 'superadmin')
         when new_role = 'owner' then jsonb_build_object('role', 'owner', 'shop_id', target_shop)
         else jsonb_build_object('role', 'branch', 'shop_id', target_shop, 'branch_id', target_branch)
       end
  where lower(email) = lower(btrim(user_email));
  get diagnostics changed = row_count;
  if changed = 0 then
    raise exception 'No account with the email %. Create it first in Authentication > Users.', user_email;
  end if;
  return format('%s → %s (applies at their next sign-in)', user_email, coalesce(new_role, 'no role'));
end;
$$;
revoke all on function public.set_user_role(text, text, text, text) from public, anon, authenticated;

-- the accounts that were here: admins become owners of shop #1, everyone gets shop #1
update auth.users
set raw_app_meta_data = raw_app_meta_data
  || jsonb_build_object('shop_id', (select id from public.shops where slug = 'blend'))
  || case when raw_app_meta_data ->> 'role' = 'admin' then '{"role": "owner"}'::jsonb else '{}'::jsonb end
where raw_app_meta_data ->> 'role' in ('admin', 'owner', 'branch') and raw_app_meta_data ->> 'shop_id' is null;

-- Settings > Accounts (super admin, in a shop): that shop's logins
create or replace function public.admin_list_accounts()
returns table (id uuid, email text, role text, branch_id uuid, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_superadmin() or public.app_shop() is null then
    raise exception 'Only the super admin can see the accounts.' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, coalesce(u.raw_app_meta_data ->> 'role', ''),
           nullif(u.raw_app_meta_data ->> 'branch_id', '')::uuid, u.created_at, u.last_sign_in_at
    from auth.users u
    where u.raw_app_meta_data ->> 'shop_id' = public.app_shop()::text
    order by u.email;
end;
$$;

drop function if exists public.admin_set_account_role(uuid, text, uuid);
create or replace function public.admin_set_account_role(account_id uuid, new_role text, new_branch_id uuid default null)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare
  shop uuid := public.app_shop();
begin
  if not public.is_superadmin() or shop is null then
    raise exception 'Only the super admin can change roles.' using errcode = '42501';
  end if;
  if new_role is not null and new_role not in ('owner', 'branch') then
    raise exception 'Unknown role %.', new_role;
  end if;
  if new_role = 'branch' and not exists (select 1 from public.branches where id = new_branch_id and shop_id = shop) then
    raise exception 'Pick the branch for this account.';
  end if;
  update auth.users
  set raw_app_meta_data = (coalesce(raw_app_meta_data, '{}'::jsonb) - 'role' - 'shop_id' - 'branch_id')
    || case
         when new_role is null then '{}'::jsonb
         when new_role = 'branch' then jsonb_build_object('role', 'branch', 'shop_id', shop, 'branch_id', new_branch_id)
         else jsonb_build_object('role', 'owner', 'shop_id', shop)
       end
  where id = account_id and raw_app_meta_data ->> 'shop_id' = shop::text;
  if not found then
    raise exception 'That account isn''t in this shop.';
  end if;
end;
$$;
revoke all on function public.admin_list_accounts() from public, anon;
revoke all on function public.admin_set_account_role(uuid, text, uuid) from public, anon;
grant execute on function public.admin_list_accounts() to authenticated;
grant execute on function public.admin_set_account_role(uuid, text, uuid) to authenticated;

-- Settings > Branches > DELETE BRANCH (super admin): the branch and every review filed under it
create or replace function public.admin_delete_branch(target uuid)
returns integer
language plpgsql security definer set search_path = public, auth as $$
declare
  branch_row public.branches%rowtype;
  login_count integer;
  deleted integer;
begin
  if not public.is_superadmin() then
    raise exception 'Only the super admin can delete branches.' using errcode = '42501';
  end if;
  select * into branch_row from public.branches where id = target and shop_id = public.app_shop();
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

-- Settings > Questions: deleting an added question erases its ratings in this shop (owners only while unrated)
create or replace function public.clear_question_ratings(question text)
returns int
language plpgsql security definer set search_path = public as $$
declare
  shop uuid := public.app_shop();
  rated boolean;
  changed int;
begin
  if shop is null or not (public.is_superadmin() or public.app_role() = 'owner') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if question is null or question not in ('q4', 'q5') then
    raise exception 'only an added question (q4, q5) can be cleared';
  end if;
  execute format('select exists (select 1 from public.reviews where shop_id = $1 and %I is not null)', question)
    into rated using shop;
  if not public.is_superadmin() and rated then
    raise exception 'Only Rately can delete a question that customers have rated (it erases their ratings).';
  end if;
  execute format('update public.reviews set %1$I = null, reasons = nullif(reasons - %1$L, ''{}''::jsonb)
                  where shop_id = $1 and (%1$I is not null or reasons ? %1$L)', question) using shop;
  get diagnostics changed = row_count;
  return changed;
end;
$$;

-- SIGN-IN HOOK: who may sign in. Super admin always (the 6-digit code is then asked by the site); owners and
-- branches only with their shop (and branch), and not while the shop is suspended.
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  meta jsonb;
  shop_status text;
begin
  select u.raw_app_meta_data into meta from auth.users u where u.id = (event ->> 'user_id')::uuid;

  if meta ->> 'role' = 'superadmin' then
    return event;
  end if;
  if meta ->> 'role' in ('owner', 'branch') and meta ->> 'shop_id' is not null
     and (meta ->> 'role' = 'owner' or meta ->> 'branch_id' is not null) then
    select s.status into shop_status from public.shops s where s.id::text = meta ->> 'shop_id';
    if shop_status in ('setup', 'active') then
      return event;
    end if;
    if shop_status = 'suspended' then
      return jsonb_build_object('error', jsonb_build_object('http_code', 403,
        'message', 'This shop is paused. Please contact Rately.'));
    end if;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403,
    'message', 'This account has no access. Please contact Rately.'));
end;
$$;
grant select on public.shops to supabase_auth_admin;
drop policy if exists "sign-in reads shops" on public.shops;
create policy "sign-in reads shops" on public.shops for select to supabase_auth_admin using (true);


-- ════ THE RATING PAGE ═════════════════════════════════════════════════════════════════════════════════
-- the shop opened at <slug>.rately.com: its id, name, whether it takes ratings, and the settings its rating and reviews
-- pages need (anyone may ask, one shop at a time)
drop function if exists public.shop_for_site(text);
create or replace function public.shop_for_site(shop_slug text)
returns table (id uuid, name text, status text, country_code text, settings jsonb)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, s.status, s.country_code,
         coalesce((select jsonb_object_agg(st.key, st.value) from public.site_settings st
                   where st.shop_id = s.id and st.key in ('questions', 'fields', 'effect', 'reviews_page')), '{}'::jsonb)
  from public.shops s where s.slug = lower(btrim(shop_slug))
$$;
revoke all on function public.shop_for_site(text) from public;
grant execute on function public.shop_for_site(text) to anon, authenticated;

-- a branch of that shop, from its QR code's ?branch=<code>
drop function if exists public.branch_for_rating(text);
create or replace function public.branch_for_rating(shop_slug text, branch_code text)
returns table (id uuid, name text, active boolean)
language sql stable security definer set search_path = public as $$
  select b.id, b.name, b.active
  from public.branches b join public.shops s on s.id = b.shop_id
  where s.slug = lower(btrim(shop_slug)) and b.code = lower(btrim(branch_code))
$$;
revoke all on function public.branch_for_rating(text, text) from public;
grant execute on function public.branch_for_rating(text, text) to anon, authenticated;

-- Where the ratings of the last hour came from, so one computer can't use up a branch's 100 an hour with made-up phones.
-- Only a fingerprint of the internet address, thrown away after the hour.
create schema if not exists private;
create table if not exists private.rating_sources (
  branch_id uuid not null references public.branches (id) on delete cascade,
  source text not null,
  at timestamptz not null default now()
);
create index if not exists rating_sources_idx on private.rating_sources (branch_id, at);
alter table private.rating_sources enable row level security;
revoke all on private.rating_sources from public, anon, authenticated;

-- Every new rating: filed under its branch (the shop's main branch when none is given) and that branch's shop;
-- refused when the shop or branch doesn't take ratings; the spam limits: 3 an hour from a phone, 30 to a branch from one
-- internet address (a shop's Wi-Fi is one address for all its guests), 100 to a branch. "overall" is worked out here from
-- the stars, as RatePage.jsx does: what was sent only counts when no question was answered.
create or replace function public.check_review_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  target public.branches%rowtype;
  headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  address text := btrim(coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-real-ip', split_part(headers ->> 'x-forwarded-for', ',', 1), ''));
begin
  new.created_at := now();
  new.overall := coalesce((select round(avg(stars)) from unnest(array[new.speed, new.staff, new.coffee, new.q4, new.q5]) stars), new.overall);

  if new.branch_id is null then
    select * into target from public.branches where shop_id = new.shop_id and is_default;
  else
    select * into target from public.branches where id = new.branch_id;
  end if;
  if target.id is null then
    raise exception 'unknown_branch';
  end if;
  if (select status from public.shops where id = target.shop_id) <> 'active' then
    raise exception 'shop_paused';
  end if;
  if not target.active then
    raise exception 'branch_closed';
  end if;
  new.branch_id := target.id;
  new.shop_id := target.shop_id;

  if new.device_id is null then
    raise exception 'missing_device';
  end if;
  if new.contact_phone is not null and new.contact_phone !~ '^\+?[0-9 ()-]{6,20}$' then
    raise exception 'bad_phone';
  end if;

  perform pg_advisory_xact_lock(1, hashtext(new.device_id::text));
  perform pg_advisory_xact_lock(2, hashtext(new.branch_id::text));
  if (select count(*) from public.reviews
      where device_id = new.device_id and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate_limit_device';
  end if;
  if (select count(*) from public.reviews
      where branch_id = new.branch_id and created_at > now() - interval '1 hour') >= 100 then
    raise exception 'rate_limit_shop';
  end if;
  delete from private.rating_sources where branch_id = new.branch_id and at < now() - interval '1 hour';
  begin
    -- (a home's or a phone's IPv6 addresses all start with the same half)
    address := regexp_replace(address, '^::ffff:', '', 'i');
    address := host(network(set_masklen(address::inet, case family(address::inet) when 6 then 64 else 32 end)));
  exception when others then
    address := ''; -- no address, or not one: never lose a rating over it
  end;
  if address <> '' then
    address := md5(new.branch_id || address);
    if (select count(*) from private.rating_sources s where s.branch_id = new.branch_id and s.source = address) >= 30 then
      raise exception 'rate_limit_shop';
    end if;
    insert into private.rating_sources (branch_id, source) values (new.branch_id, address);
  end if;
  return new;
end;
$$;

-- THE PUBLIC REVIEWS PAGE (<slug>.rately.com/#/reviews): one shop's numbers and picked comments
drop function if exists public.public_reviews_summary(text);
create or replace function public.public_reviews_summary(shop_slug text, branch_code text default null)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  shop public.shops%rowtype;
  page jsonb;
  featured jsonb;
  target uuid;
  question_avgs text;
  result jsonb;
begin
  select * into shop from public.shops where slug = lower(btrim(shop_slug));
  if shop.id is null or shop.status <> 'active' then
    return jsonb_build_object('enabled', false);
  end if;
  page := coalesce((select value from public.site_settings where shop_id = shop.id and key = 'reviews_page'), '{}'::jsonb);
  featured := case when jsonb_typeof(page -> 'featured') = 'array' then page -> 'featured' else '[]'::jsonb end;
  if page -> 'enabled' is distinct from 'true'::jsonb then -- (closed until super admin opens it)
    return jsonb_build_object('enabled', false);
  end if;
  if nullif(btrim(coalesce(branch_code, '')), '') is not null then
    select b.id into target from public.branches b where b.shop_id = shop.id and b.code = lower(btrim(branch_code));
    if target is null then
      return jsonb_build_object('enabled', true, 'unknown_branch', true);
    end if;
  end if;

  select string_agg(format('%L, round(avg(r.%I), 2)', a.attname, a.attname), ', ' order by a.attnum)
  into question_avgs
  from pg_attribute a
  where a.attrelid = 'public.reviews'::regclass and a.attnum > 0 and not a.attisdropped
    and a.atttypid = 'int4'::regtype and a.attname <> 'overall';

  execute format($q$
    select jsonb_build_object(
      'enabled', true,
      'count', count(*),
      'average', round(avg(r.overall)::numeric, 2),
      'stars', jsonb_build_array(
        count(*) filter (where r.overall = 1), count(*) filter (where r.overall = 2),
        count(*) filter (where r.overall = 3), count(*) filter (where r.overall = 4),
        count(*) filter (where r.overall = 5)),
      'questions', jsonb_strip_nulls(jsonb_build_object(%s)))
    from public.reviews r
    where r.shop_id = $1 and ($2 is null or r.branch_id = $2)
  $q$, coalesce(question_avgs, '')) into result using shop.id, target;

  result := result || jsonb_build_object('comments', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', v.id, 'created_at', v.created_at, 'stars', v.overall, 'comment', v.comment, 'order', v.order_details
    ) order by f.n)
    from jsonb_array_elements(featured) with ordinality f(item, n)
    join public.reviews v on v.id::text = f.item ->> 'id'
    where f.n <= 16 and v.shop_id = shop.id and v.comment is not null
      and (target is null or v.branch_id = target)), '[]'::jsonb));
  return result;
end;
$$;
revoke all on function public.public_reviews_summary(text, text) from public;
grant execute on function public.public_reviews_summary(text, text) to anon, authenticated;


-- ════ KEEP REVIEWS FOR A WHILE (Settings > Data), PER SHOP ════════════════════════════════════════════
drop function if exists public.kept_months();
create or replace function public.kept_months(shop uuid) returns int
language sql stable set search_path = public as $$
  select coalesce((
    select m::int from (
      select case when jsonb_typeof(value -> 'months') = 'number' then (value ->> 'months')::numeric end as m
      from public.site_settings where shop_id = shop and key = 'retention'
    ) chosen
    where m in (0, 6, 12, 24, 36)
  ), 12)
$$;

create or replace function public.delete_old_reviews() returns int
language plpgsql security definer set search_path = public as $$
declare
  s record;
  months int;
  gone int;
  total int := 0;
begin
  perform set_config('rately.for_good', 'on', true); -- (005 keeps deleted reviews 14 days: not these, they are meant to go)
  for s in select id from public.shops loop
    months := public.kept_months(s.id);
    gone := 0;
    if months > 0 then
      delete from public.reviews where shop_id = s.id and created_at < now() - make_interval(months => months);
      get diagnostics gone = row_count;
    end if;
    insert into public.review_cleanups (shop_id, kept_months, deleted) values (s.id, months, gone);
    total := total + gone;
  end loop;
  delete from public.review_cleanups where ran_at < now() - interval '1 year';
  return total;
end;
$$;
revoke all on function public.delete_old_reviews() from public, anon, authenticated;

create or replace function public.review_cleanup_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  scheduled boolean := false;
  last_run timestamptz;
  last_deleted int;
begin
  if not public.is_superadmin() or public.app_shop() is null then
    raise exception 'Only the super admin can see the clean-up.' using errcode = '42501';
  end if;
  if to_regclass('cron.job') is not null then
    execute 'select exists (select 1 from cron.job where jobname = ''delete-old-reviews'' and active)' into scheduled;
  end if;
  select c.ran_at, c.deleted into last_run, last_deleted
  from public.review_cleanups c where c.shop_id = public.app_shop() order by c.id desc limit 1;
  return jsonb_build_object('scheduled', scheduled, 'last_run', last_run, 'last_deleted', last_deleted);
end;
$$;

commit;
