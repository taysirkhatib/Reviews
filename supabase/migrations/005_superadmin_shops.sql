-- RATELY 005: RUNNING EVERY SHOP FROM SUPER ADMIN (admin.rately.com)
-- Run after 001 to 004. One transaction: if any step fails, nothing changes. Safe to run again; when an older file is
-- run again, run the ones after it again too, in order.
--
-- What it adds
--   shops        the owner's name and phone, the price per branch, the new-shop steps that aren't finished, "deleted"
--                (closed at once, erased after 30 days)
--   admins       three levels (full, billing, view), their devices, sign-out when nothing is done, backup codes
--   activity     every change, payment, export and sign-in, with who did it and from where
--   superadmin_* the only way the super admin reads or changes anything: each function checks who is asking first, and
--                writes its line in the activity log in the same step. A shop's own rows are no longer open to it.
-- The numbers of the pages are in 006, backups and health in 007.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;


-- ════ SHOPS ═══════════════════════════════════════════════════════════════════════════════════════════
--   price        in US dollars, for each open branch and period; null = not set yet
--   period       month | year
--   speaks       the language its owner is written to in (WhatsApp messages)
--   setup        a new shop's form while it is in setup: { step, … }, as typed
--   status_before / deleted_at   what it goes back to when it is restored, and when it was deleted
alter table public.shops
  add column if not exists owner_name text not null default '' check (char_length(owner_name) <= 60),
  add column if not exists owner_phone text not null default '' check (owner_phone ~ '^[0-9 +()-]{0,20}$'),
  add column if not exists speaks text not null default 'en' check (speaks in ('en', 'ar')),
  add column if not exists price numeric(10, 2) check (price > 0),
  add column if not exists period text not null default 'month' check (period in ('month', 'year')),
  add column if not exists setup jsonb check (pg_column_size(setup) <= 20000),
  add column if not exists status_before text check (status_before in ('active', 'suspended')),
  add column if not exists deleted_at timestamptz;
alter table public.shops drop constraint if exists shops_status_check;
alter table public.shops add constraint shops_status_check check (status in ('setup', 'active', 'suspended', 'deleted'));
alter table public.shops drop constraint if exists shops_slug_check;
alter table public.shops add constraint shops_slug_check check (
  slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 40
  and slug not in ('www', 'admin', 'app', 'api', 'mail', 'demo', 'staging', 'rately', 'status', 'help', 'new', 'home'));

-- settings of a shop (one row a key): also "look" (colours, lettering, name, logo), "words" (the rating page's own
-- words) and "order_types" (one QR code a branch, or two, and whether the second asks takeaway or delivery)
alter table public.site_settings add column if not exists updated_by uuid;

-- a review's order type: its QR code, or what a guest of the takeaway code picked (src/core/orderTypes.js)
alter table public.reviews drop constraint if exists reviews_order_type_check;
alter table public.reviews add constraint reviews_order_type_check check (order_type in ('inhouse', 'takeaway', 'pickup', 'delivery'));

-- what was deleted, kept 14 days so one shop can go back to a night (007): whole reviews and AI reports, and the
-- ratings of a deleted question ({ id, question, stars, reason }, and one row { question } that says it was deleted)
create table if not exists private.removed (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  shop_id uuid not null,
  kind text not null check (kind in ('review', 'report', 'rating')),
  data jsonb not null
);
create index if not exists removed_shop_idx on private.removed (shop_id, at);

-- Rately's own settings (one row): sign out when nothing is done for this long; what the plan includes, for Database &
-- storage (another plan or your own server: update private.rately set database_gb = 0.5, files_gb = 1;)
create table if not exists private.rately (
  id boolean primary key default true check (id),
  idle_minutes int not null default 30 check (idle_minutes in (15, 30, 60, 480)),
  database_gb numeric not null default 8 check (database_gb > 0),
  files_gb numeric not null default 100 check (files_gb > 0)
);
insert into private.rately (id) values (true) on conflict (id) do nothing;


-- ════ WHO IS ASKING ═══════════════════════════════════════════════════════════════════════════════════
-- An admin's level is in the account's app_metadata: "full" (or nothing), "billing" or "view".
--   full     everything, admins and exports included
--   billing  shops and payments only
--   view     sees all but phone numbers, changes nothing

-- the devices admins are signed in on: one row a sign-in (auth.sessions), made once the 6-digit code (or a backup code)
-- was right
create table if not exists private.admin_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  used_at timestamptz not null default now(),
  device text not null default '',
  ip text not null default '',
  by_code boolean not null default false
);
-- the backup codes (only their fingerprints), the wrong ones typed, and when a password and a phone were changed
create table if not exists private.admin_codes (
  user_id uuid not null references auth.users (id) on delete cascade,
  hash text not null,
  made_at timestamptz not null default now(),
  used_at timestamptz,
  primary key (user_id, hash)
);
create table if not exists private.admin_tries (
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create table if not exists private.admin_changes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  password_at timestamptz,
  phone_at timestamptz
);

-- the level of the admin who is asking, or null: an admin account, signed in with the code too, on a device that wasn't
-- signed out and was used lately. Asked from the tables, not only from the sign-in: a removed admin is out at once.
create or replace function private.admin_level() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(u.raw_app_meta_data ->> 'level', 'full')
  from private.admin_sessions a
  join auth.sessions s on s.id = a.id
  join auth.users u on u.id = a.user_id
  where a.id::text = auth.jwt() ->> 'session_id' and u.id = auth.uid()
    and u.raw_app_meta_data ->> 'role' = 'superadmin'
    and (a.by_code or auth.jwt() ->> 'aal' = 'aal2')
    and a.used_at > now() - make_interval(mins => (select r.idle_minutes + 1 from private.rately r))
$$;

-- the first line of every superadmin_* function: which levels may use it (full always may)
create or replace function private.need(variadic levels text[] default '{}') returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  mine text := private.admin_level();
begin
  if mine is null then
    raise exception 'signed_out' using errcode = '42501';
  end if;
  if mine <> 'full' and mine <> all (levels) then
    raise exception 'Your account can''t do this.' using errcode = '42501';
  end if;
  return mine;
end;
$$;

create or replace function public.is_superadmin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.admin_level() is not null
$$;
-- for the server functions and the rules of the logo files
create or replace function public.superadmin_level() returns text
language sql stable security definer set search_path = '' as $$
  select private.admin_level()
$$;

-- the shop this request is about: that of the login that asks. (The super admin names its shop in each function.)
-- Asked from the tables, not only from the sign-in, which stays good for an hour: a login that was removed or signed out, or
-- whose shop was suspended, has no shop at once, and so sees nothing.
create or replace function public.app_shop() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.id
  from auth.sessions e
  join auth.users u on u.id = e.user_id
  join public.shops s on s.id = nullif(u.raw_app_meta_data ->> 'shop_id', '')::uuid
  where e.id = nullif(auth.jwt() ->> 'session_id', '')::uuid and u.id = auth.uid()
    and u.raw_app_meta_data ->> 'role' in ('owner', 'branch', 'custom') and s.status in ('setup', 'active')
$$;
-- an owner, and a custom login without a branch (what a custom login may open: can_open() in dashboard.sql)
create or replace function public.sees_every_branch() returns boolean
language sql stable set search_path = public as $$
  select public.app_role() = 'owner' or (public.app_role() = 'custom' and public.app_branch() is null)
$$;
create or replace function public.can_see_branch(branch uuid) returns boolean
language sql stable set search_path = public as $$
  select exists (
    select 1 from public.branches b
    where b.id = branch and b.shop_id = public.app_shop()
      and (public.sees_every_branch() or b.id = public.app_branch()))
$$;


-- ════ THE ACTIVITY LOG ════════════════════════════════════════════════════════════════════════════════
--   who / who_name / who_role   the account, its name as it was then, superadmin | owner | branch | custom | system
--   part      the editing page that was saved (look, words, questions, …): "changed by", and the warning before two
--             people overwrite each other
--   shop_id has no foreign key: the line stays when the shop is erased
create table if not exists private.activity (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who uuid,
  who_name text not null default '',
  who_role text not null default 'system',
  type text not null check (type in ('signin', 'payment', 'shop', 'setting', 'branch', 'login', 'data', 'ai', 'alert', 'security')),
  shop_id uuid,
  shop_name text,
  part text,
  what text not null,
  more text not null default '',
  device text not null default '',
  ip text not null default ''
);
create index if not exists activity_at_idx on private.activity (at desc);
create index if not exists activity_shop_idx on private.activity (shop_id, at desc);
create index if not exists activity_who_idx on private.activity (who, type, at desc);

-- "Chrome on Windows"
create or replace function private.device_name(agent text) returns text
language sql immutable set search_path = '' as $$
  select case when coalesce(agent, '') = '' then ''
    else case
      when agent ~ 'Edg' then 'Edge' when agent ~ 'OPR|Opera' then 'Opera' when agent ~ 'SamsungBrowser' then 'Samsung Internet'
      when agent ~ 'Firefox|FxiOS' then 'Firefox' when agent ~ 'Chrome|CriOS' then 'Chrome' when agent ~ 'Safari' then 'Safari'
      else 'A browser' end
    || case
      when agent ~ 'iPhone' then ' on iPhone' when agent ~ 'iPad' then ' on iPad' when agent ~ 'Android' then ' on Android'
      when agent ~ 'Windows' then ' on Windows' when agent ~ 'Mac OS' then ' on Mac' when agent ~ 'Linux|CrOS' then ' on Linux'
      else '' end end
$$;
-- the device and address of this request, from its headers
create or replace function private.asked_from(out device text, out ip text)
language plpgsql stable set search_path = '' as $$
declare
  h jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
begin
  device := private.device_name(h ->> 'user-agent');
  ip := btrim(coalesce(h ->> 'cf-connecting-ip', h ->> 'x-real-ip', split_part(h ->> 'x-forwarded-for', ',', 1), ''));
  if ip !~ '^[0-9a-fA-F.:]{3,45}$' then
    ip := '';
  end if;
end;
$$;

-- Adds a line. by: the account that did it (default: the one asking; null = the server itself). Two settings saved in
-- one go (questions and boxes) share a line.
create or replace function private.note(kind text, the_shop uuid, what text, more text default '', the_part text default null,
                                        by uuid default auth.uid(), from_device text default null, from_ip text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  u auth.users%rowtype;
  s public.shops%rowtype;
  role text;
  origin record := private.asked_from();
begin
  if the_part is not null then
    update private.activity a set more = left(concat_ws(', ', nullif(a.more, ''), nullif(note.more, '')), 400)
    where a.at = now() and a.shop_id = the_shop and a.part = the_part and a.who is not distinct from by;
    if found then return; end if;
  end if;
  select * into u from auth.users where id = by;
  select * into s from public.shops where id = the_shop;
  role := coalesce(u.raw_app_meta_data ->> 'role', 'system');
  insert into private.activity (who, who_name, who_role, type, shop_id, shop_name, part, what, more, device, ip)
  values (u.id,
    coalesce(case role
      when 'superadmin' then coalesce(nullif(u.raw_app_meta_data ->> 'name', ''), split_part(u.email, '@', 1))
      when 'owner' then coalesce(nullif(s.owner_name, ''), u.email)
      when 'branch' then coalesce((select b.name from public.branches b where b.id::text = u.raw_app_meta_data ->> 'branch_id'), u.email)
      when 'custom' then concat_ws(', ', split_part(u.email, '@', 1), u.raw_app_meta_data ->> 'title')
    end, ''),
    role, kind, the_shop, s.name, the_part, what, left(coalesce(note.more, ''), 400),
    coalesce(from_device, case when u.id is null then 'Server' else origin.device end, ''),
    coalesce(from_ip, case when u.id is null then '' else origin.ip end, ''));
end;
$$;


-- ════ SIGNING IN ═════════════════════════════════════════════════════════════════════════════════════
-- What the site asks first, and again (at most once a minute) while somebody uses it:
--   { "signed_out": true }                 this device was signed out, or nothing was done for too long
--   { "needs_code": true, "codes": n }     the password was right: now the 6 digits (or one of the n backup codes left)
--   { id, name, email, level, idle, codes, password_at, phone_at, signed_in_at, by_code }
create or replace function public.superadmin_me() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  u auth.users%rowtype;
  a private.admin_sessions%rowtype;
  this uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  minutes int := (select r.idle_minutes from private.rately r);
  origin record := private.asked_from();
  codes int;
begin
  select * into u from auth.users where id = auth.uid();
  if u.id is null or u.raw_app_meta_data ->> 'role' is distinct from 'superadmin' then
    raise exception 'This site is only for Rately''s admins.' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.sessions s where s.id = this and s.user_id = u.id) then
    return '{"signed_out": true}';
  end if;
  select count(*) into codes from private.admin_codes c where c.user_id = u.id and c.used_at is null;

  select * into a from private.admin_sessions where id = this;
  if a.id is null then
    if auth.jwt() ->> 'aal' is distinct from 'aal2' then
      return jsonb_build_object('needs_code', true, 'codes', codes);
    end if;
    insert into private.admin_sessions (id, user_id, device, ip) values (this, u.id, origin.device, origin.ip)
    returning * into a;
    perform private.note('signin', null, 'Signed in');
  elsif a.used_at < now() - make_interval(mins => minutes) then
    delete from auth.sessions where id = this;
    delete from private.admin_sessions where id = this;
    return '{"signed_out": true}';
  else
    update private.admin_sessions set used_at = now(), device = origin.device, ip = origin.ip where id = this;
  end if;

  return jsonb_build_object('id', u.id, 'email', u.email, 'level', coalesce(u.raw_app_meta_data ->> 'level', 'full'),
    'name', coalesce(nullif(u.raw_app_meta_data ->> 'name', ''), split_part(u.email, '@', 1)), 'idle', minutes, 'codes', codes,
    'password_at', (select c.password_at from private.admin_changes c where c.user_id = u.id),
    'phone_at', (select c.phone_at from private.admin_changes c where c.user_id = u.id),
    'signed_in_at', a.started_at, 'by_code', a.by_code and auth.jwt() ->> 'aal' is distinct from 'aal2');
end;
$$;

-- a backup code's fingerprint, and new codes: 8 letters that can't be mixed up
create or replace function private.code_hash(owner uuid, code text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(owner::text || ':' || regexp_replace(lower(code), '[^a-z]', '', 'g'), 'UTF8')), 'hex')
$$;
create or replace function private.random_letters(n int) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz', 1 + get_byte(r.bytes, 0) % 23, 1), '')
  from generate_series(1, n) i cross join lateral (select uuid_send(gen_random_uuid()) as bytes where i > 0) r
$$;

-- Signs in with a backup code when the phone is lost: each works once, 5 wrong ones wait 15 minutes.
-- → { "ok": true } | { "wrong": true, "left": tries } | { "wait": true }
create or replace function public.superadmin_use_code(code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  this uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  origin record := private.asked_from();
  tries int;
begin
  if not exists (select 1 from auth.users u where u.id = me and u.raw_app_meta_data ->> 'role' = 'superadmin')
     or not exists (select 1 from auth.sessions s where s.id = this and s.user_id = me) then
    raise exception 'signed_out' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(3, hashtext(me::text)); -- two tries at once can't share a count or a code
  select count(*) into tries from private.admin_tries t where t.user_id = me and t.at > now() - interval '15 minutes';
  if tries >= 5 then
    return '{"wait": true}';
  end if;
  update private.admin_codes c set used_at = now()
  where c.user_id = me and c.hash = private.code_hash(me, code) and c.used_at is null;
  if not found then
    insert into private.admin_tries (user_id) values (me);
    return jsonb_build_object('wrong', true, 'left', 4 - tries);
  end if;
  delete from private.admin_tries where user_id = me;
  insert into private.admin_sessions (id, user_id, device, ip, by_code) values (this, me, origin.device, origin.ip, true)
  on conflict (id) do update set by_code = true, used_at = now();
  perform private.note('signin', null, 'Signed in', 'With a backup code');
  return '{"ok": true}';
end;
$$;

-- 10 new backup codes: the only time they are shown. The old ones stop working.
create or replace function public.superadmin_new_codes() returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  codes text[];
begin
  perform private.need('billing', 'view');
  select array_agg(private.random_letters(4) || '-' || private.random_letters(4)) into codes from generate_series(1, 10);
  delete from private.admin_codes where user_id = auth.uid();
  insert into private.admin_codes (user_id, hash) select auth.uid(), private.code_hash(auth.uid(), c) from unnest(codes) c;
  perform private.note('security', null, 'Made new backup codes');
  return codes;
end;
$$;

-- before the 6-digit codes move to a new phone in a session opened with a backup code: the lost phone's are forgotten
create or replace function public.superadmin_forget_phone() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('billing', 'view');
  delete from auth.mfa_factors where user_id = auth.uid();
end;
$$;
-- the site tells when a password or a phone was changed (Supabase makes the change itself)
create or replace function public.superadmin_changed(thing text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('billing', 'view');
  if thing not in ('password', 'phone') then
    raise exception 'password or phone';
  end if;
  insert into private.admin_changes (user_id, password_at, phone_at)
  values (auth.uid(), case thing when 'password' then now() end, case thing when 'phone' then now() end)
  on conflict (user_id) do update set password_at = coalesce(excluded.password_at, admin_changes.password_at),
                                      phone_at = coalesce(excluded.phone_at, admin_changes.phone_at);
  perform private.note('security', null, case thing when 'password' then 'Changed their own password' else 'Moved the 6-digit codes to a new phone' end);
end;
$$;

-- Admins, and the devices they are signed in on
create or replace function public.superadmin_admins() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email,
      'name', coalesce(nullif(u.raw_app_meta_data ->> 'name', ''), split_part(u.email, '@', 1)),
      'level', coalesce(u.raw_app_meta_data ->> 'level', 'full'),
      'step', exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified'),
      'seen', (select max(a.at) from private.activity a where a.who = u.id and a.type = 'signin')) order by u.created_at)
    from auth.users u where u.raw_app_meta_data ->> 'role' = 'superadmin'), '[]');
end;
$$;
create or replace function public.superadmin_sessions() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('view');
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'who', a.user_id, 'device', a.device, 'ip', a.ip, 'used', a.used_at,
      'here', a.id::text = auth.jwt() ->> 'session_id') order by a.used_at desc)
    from private.admin_sessions a join auth.sessions s on s.id = a.id
    where a.used_at > now() - make_interval(mins => (select r.idle_minutes from private.rately r))), '[]');
end;
$$;
create or replace function public.superadmin_end_session(session uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  a private.admin_sessions%rowtype;
begin
  if private.need('billing', 'view') <> 'full' and not exists (select 1 from private.admin_sessions v where v.id = session and v.user_id = auth.uid()) then
    raise exception 'Your account can''t do this.' using errcode = '42501';
  end if;
  delete from private.admin_sessions where id = session returning * into a;
  delete from auth.sessions where id = session and exists (select 1 from auth.users u where u.id = user_id and u.raw_app_meta_data ->> 'role' = 'superadmin');
  if a.id is not null and a.id::text is distinct from auth.jwt() ->> 'session_id' then
    perform private.note('security', null, 'Signed out a device', concat_ws(', ', nullif(a.device, ''),
      (select coalesce(nullif(u.raw_app_meta_data ->> 'name', ''), u.email) from auth.users u where u.id = a.user_id)));
  end if;
end;
$$;
create or replace function public.superadmin_set_idle(minutes int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need();
  update private.rately set idle_minutes = minutes where idle_minutes is distinct from minutes;
  if found then
    perform private.note('security', null, 'Changed when admins are signed out',
      case when minutes < 60 then 'After ' || minutes || ' minutes' when minutes = 60 then 'After 1 hour' else 'After ' || minutes / 60 || ' hours' end);
  end if;
end;
$$;

-- SIGN-IN HOOK: who may sign in. Super admins always (the site then asks for the code); owners and branch managers only
-- with their shop (and branch), and not while the shop is suspended or deleted. A sign-in with the password adds a line.
create or replace function private.note_signin(account uuid, session text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s jsonb := (select to_jsonb(v) from auth.sessions v where v.id::text = session);
  shop uuid := (select nullif(u.raw_app_meta_data ->> 'shop_id', '')::uuid from auth.users u where u.id = account);
begin
  perform private.note('signin', shop, 'Signed in', by => account, from_device => private.device_name(s ->> 'user_agent'),
                       from_ip => coalesce(split_part(s ->> 'ip', '/', 1), ''));
exception when others then
  raise warning 'Sign-in not logged: %', sqlerrm; -- never keep somebody out over a line in the log
end;
$$;
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  meta jsonb;
  shop_status text;
begin
  select u.raw_app_meta_data into meta from auth.users u where u.id = (event ->> 'user_id')::uuid;

  if meta ->> 'role' = 'superadmin' then
    return event;
  end if;
  if meta ->> 'role' in ('owner', 'branch', 'custom') and meta ->> 'shop_id' is not null
     and (meta ->> 'role' <> 'branch' or meta ->> 'branch_id' is not null) then
    select s.status into shop_status from public.shops s where s.id::text = meta ->> 'shop_id';
    if shop_status in ('setup', 'active') then
      -- not used for 7 days: signed out. (Supabase writes the time of this renewal only after asking here; refreshed_at is in UTC)
      if exists (select 1 from auth.sessions e where e.id::text = event -> 'claims' ->> 'session_id'
                 and coalesce(e.refreshed_at at time zone 'UTC', e.created_at) < now() - interval '7 days') then
        return jsonb_build_object('error', jsonb_build_object('http_code', 403,
          'message', 'Signed out after 7 days without use. Please sign in again.'));
      end if;
      if event ->> 'authentication_method' = 'password' then
        perform private.note_signin((event ->> 'user_id')::uuid, event -> 'claims' ->> 'session_id');
      end if;
      return event;
    end if;
    if shop_status in ('suspended', 'deleted') then
      return jsonb_build_object('error', jsonb_build_object('http_code', 403,
        'message', 'This shop is paused. Please contact Rately.'));
    end if;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403,
    'message', 'This account has no access. Please contact Rately.'));
end;
$$;
grant usage on schema private to supabase_auth_admin;
revoke all on function private.note_signin(uuid, text) from public;
grant execute on function private.note_signin(uuid, text) to supabase_auth_admin;


-- ════ RULES ═══════════════════════════════════════════════════════════════════════════════════════════
-- A shop's rows are for its own logins (a custom one: only what its pages show). The super admin has no rules here: it goes
-- through superadmin_*.
drop policy if exists "super admin edits shops" on public.shops;
drop policy if exists "super admin adds shops" on public.shops;
revoke insert, update on public.shops from authenticated;
-- what the shop's people need of their own shop (not the price, the notes or the unfinished form)
revoke select on public.shops from authenticated;
grant select (id, slug, name, business_type, status, country_code, time_zone) on public.shops to authenticated;

drop policy if exists "shop staff read reviews" on public.reviews;
drop policy if exists "shop staff mark contacted" on public.reviews;
drop policy if exists "super admin deletes reviews" on public.reviews;
create policy "shop staff read reviews" on public.reviews
  for select to authenticated using (
    shop_id = (select public.app_shop())
    and ((select public.sees_every_branch()) or branch_id = (select public.app_branch()))
    and ((select public.can_open('followup', 'customers')) or (select current_setting('rately.page', true)) = 'on'));
create policy "shop staff mark contacted" on public.reviews
  for update to authenticated
  using (
    shop_id = (select public.app_shop())
    and ((select public.sees_every_branch()) or branch_id = (select public.app_branch()))
    and (select public.can_open('followup')))
  with check (shop_id = (select public.app_shop()));
revoke delete on public.reviews from authenticated;

drop policy if exists "shop staff read branches" on public.branches;
drop policy if exists "super admin adds branches" on public.branches;
drop policy if exists "super admin edits branches" on public.branches;
create policy "shop staff read branches" on public.branches
  for select to authenticated using (
    shop_id = (select public.app_shop())
    and ((select public.sees_every_branch()) or id = (select public.app_branch())));
revoke insert, update on public.branches from authenticated;

-- the settings a login may save: the owner's, or those of a custom login's pages
create or replace function public.can_save_setting(key text) returns boolean
language sql stable set search_path = public as $$
  select public.app_role() in ('owner', 'custom') and case
    when key in ('questions', 'fields') then public.can_open('questions')
    when key = 'effect' then public.can_open('effects')
    when key = 'reviews_page' then public.can_open('reviews-page')
    else false end
$$;
drop policy if exists "shop staff add settings" on public.site_settings;
drop policy if exists "shop staff change settings" on public.site_settings;
create policy "shop staff add settings" on public.site_settings
  for insert to authenticated
  with check (shop_id = (select public.app_shop()) and public.can_save_setting(key));
create policy "shop staff change settings" on public.site_settings
  for update to authenticated
  using (shop_id = (select public.app_shop()) and public.can_save_setting(key))
  with check (shop_id = (select public.app_shop()) and public.can_save_setting(key));

drop policy if exists "shop staff read ai reports" on public.ai_reports;
drop policy if exists "super admin deletes ai reports" on public.ai_reports;
create policy "shop staff read ai reports" on public.ai_reports
  for select to authenticated using (
    shop_id = (select public.app_shop()) and (select public.can_open('ai')) and (
      ((select public.sees_every_branch())
        and ((kind = 'monthly' and branch_id is null)
             or (select count(*) from public.branches b where b.active and b.shop_id = (select public.app_shop())) <= 1))
      or branch_id = (select public.app_branch())));

drop policy if exists "super admin reads payments" on public.shop_payments;
revoke all on public.shop_payments from authenticated;

-- the super admin's old ways in (a shop opened with x-rately-shop)
drop function if exists public.admin_list_accounts();
drop function if exists public.admin_set_account_role(uuid, text, uuid);
drop function if exists public.admin_delete_branch(uuid);
drop function if exists public.review_cleanup_status();
drop function if exists public.superadmin_record_payment(uuid, date, text, date, numeric, text);


-- ════ SAVING A SHOP'S SETTINGS ════════════════════════════════════════════════════════════════════════
create or replace function private.keep_name(months int) returns text
language sql immutable set search_path = '' as $$
  select case months when 0 then 'Forever' when 6 then '6 months' when 12 then '1 year' else months / 12 || ' years' end
$$;

-- What changed, in a few words for the activity log: “Food taste” → “Food quality”
create or replace function private.change_text(setting text, was jsonb, now_is jsonb) returns text
language plpgsql immutable set search_path = '' as $$
declare
  names constant jsonb := '{"off": "Off", "none": "Off", "classic": "Classic", "corners": "Both corners", "sunrise": "Sunrise", "frame": "Frame", "double": "Double lines",
    "hanging": "Hanging", "brand": "Own theme", "brand2": "Second own theme", "winter": "Winter", "autumn": "Autumn", "ramadan": "Ramadan & Eid", "spring": "Spring"}';
  tables constant jsonb := '{"plan": "Plan", "model": "Model", "lamps": "Lamps", "cafe": "Café lamps"}';
  list text[];
begin
  if setting in ('questions', 'fields') then
    if jsonb_typeof(was) is distinct from 'array' or jsonb_typeof(now_is) is distinct from 'array' then
      return '';
    end if;
    select array_agg(t.text order by t.place, t.pos) into list from (
      select 1 as place, n.pos, case
          when o.item is null then 'Added “' || (n.item ->> 'label') || '”'
          when o.item ->> 'label' is distinct from n.item ->> 'label' then '“' || (o.item ->> 'label') || '” → “' || (n.item ->> 'label') || '”'
          when o.item <> n.item then '“' || (n.item ->> 'label') || '”' end as text
      from jsonb_array_elements(now_is) with ordinality n(item, pos)
      left join jsonb_array_elements(was) o(item) on o.item ->> 'key' = n.item ->> 'key'
      union all
      select 2, o.pos, 'Deleted “' || (o.item ->> 'label') || '”'
      from jsonb_array_elements(was) with ordinality o(item, pos)
      where not exists (select 1 from jsonb_array_elements(now_is) n(item) where n.item ->> 'key' = o.item ->> 'key')
    ) t where t.text is not null;
    return case when list is null then case when setting = 'questions' then 'Their order' else '' end
                when cardinality(list) > 3 then array_to_string(list[1:3], ', ') || ' and ' || cardinality(list) - 3 || ' more'
                else array_to_string(list, ', ') end;
  end if;

  if setting in ('look', 'words') then
    if was is null then
      return ''; -- the first save: until now it was as the shop's folder says
    end if;
    select array_agg(t.name order by t.pos) into list from (
      select n.name, min(n.pos) as pos
      from (values
        ('look', 1, 'title', 'name'), ('look', 2, 'subtitle', 'small line'), ('look', 3, 'logo', 'logo'), ('look', 4, 'font', 'lettering'),
        ('look', 5, 'page', 'background'), ('look', 6, 'card', 'boxes'), ('look', 7, 'text', 'text'), ('look', 8, 'stars', 'stars'),
        ('look', 9, 'button', 'button'), ('look', 10, 'onButton', 'words on the button'), ('look', 11, 'mode', 'dark or light'),
        ('words', 1, 'line', 'under the name'), ('words', 2, 'good', 'after good stars'), ('words', 3, 'low', 'after low stars'),
        ('words', 4, 'send', 'button'), ('words', 5, 'thanks', 'after sending'), ('words', 6, 'text', 'after sending'), ('words', 7, 'soon', 'after sending')
      ) n(setting, pos, key, name)
      where n.setting = change_text.setting and coalesce(was -> n.key, '""') <> coalesce(now_is -> n.key, '""')
      group by n.name) t;
    return upper(left(array_to_string(list, ', '), 1)) || substr(array_to_string(list, ', '), 2);
  end if;

  if setting = 'effect' then
    return concat_ws(', ',
      case when coalesce(was ->> 'lines', 'off') <> coalesce(now_is ->> 'lines', 'off')
        then 'Lines: ' || coalesce(names ->> coalesce(was ->> 'lines', 'off'), 'Off') || ' → ' || coalesce(names ->> (now_is ->> 'lines'), 'Off') end,
      case when coalesce(was ->> 'theme', 'off') <> coalesce(now_is ->> 'theme', 'off')
        then 'Falling: ' || coalesce(names ->> coalesce(was ->> 'theme', 'off'), 'Off') || ' → ' || coalesce(names ->> (now_is ->> 'theme'), 'Off') end);
  elsif setting = 'reviews_page' then
    return case
      when coalesce(was ->> 'enabled', 'false') <> coalesce(now_is ->> 'enabled', 'false')
        then case when coalesce(now_is ->> 'enabled', 'false') = 'true' then 'Closed → Open' else 'Open → Closed' end
      when was ->> 'heading' <> now_is ->> 'heading' then 'Title: “' || (was ->> 'heading') || '” → “' || (now_is ->> 'heading') || '”'
      when was -> 'featured' is distinct from now_is -> 'featured' then 'The comments shown' else '' end;
  elsif setting = 'retention' then
    return private.keep_name(coalesce((was ->> 'months')::int, 12)) || ' → ' || private.keep_name(coalesce((now_is ->> 'months')::int, 12));
  elsif setting = 'ai_reports' then
    return case when now_is ->> 'enabled' = 'false' then 'On → Off' else 'Off → On' end;
  elsif setting = 'customers' then
    return case when now_is ->> 'send' = 'false' then 'On → Off' else 'Off → On' end;
  elsif setting = 'tables' then
    return concat_ws(', ',
      case when coalesce(was ->> 'on', 'false') <> now_is ->> 'on' then case when now_is ->> 'on' = 'true' then 'Off → On' else 'On → Off' end end,
      case when was ->> 'design' <> now_is ->> 'design' then 'Design: ' || (tables ->> (was ->> 'design')) || ' → ' || (tables ->> (now_is ->> 'design')) end);
  elsif setting = 'order_types' then
    return concat_ws(', ',
      case when was is null or was - 'ask' <> now_is - 'ask' then
        coalesce(case was ->> 'two' when 'false' then 'One code' else (was ->> 'inhouse') || ' and ' || (was ->> 'takeaway') end || ' → ', '')
        || case now_is ->> 'two' when 'false' then 'One code' else concat_ws(' and ', now_is ->> 'inhouse', now_is ->> 'takeaway') end end,
      case when coalesce(was ->> 'ask', 'true') <> coalesce(now_is ->> 'ask', 'true') then
        'Takeaway or delivery: ' || case when now_is ->> 'ask' = 'false' then 'Asked → Not asked' else 'Not asked → Asked' end end);
  end if;
  return '';
end;
$$;

-- the editing page each setting belongs to
create or replace function private.part_of(setting text) returns text
language sql immutable set search_path = '' as $$
  select case setting when 'fields' then 'questions' when 'effect' then 'effects' when 'reviews_page' then 'reviews'
                      when 'retention' then 'data' when 'ai_reports' then 'ai' when 'order_types' then 'kinds'
                      else split_part(setting, ':', 1) end -- ("floor:<branch>", 008)
$$;

-- every save, the owner's own too: who and when, and a line in the log. Saving the same again changes nothing.
create or replace function private.setting_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- only super admin opens or closes the reviews page: what a shop's login sends for it is left out
  if new.key = 'reviews_page' and public.app_shop() is not null then
    new.value := (new.value - 'enabled') || case when tg_op = 'UPDATE' and old.value ? 'enabled' then jsonb_build_object('enabled', old.value -> 'enabled') else '{}' end;
  end if;
  if tg_op = 'UPDATE' and old.value = new.value then
    return null;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;
drop trigger if exists setting_stamp on public.site_settings;
create trigger setting_stamp before insert or update on public.site_settings
  for each row execute function private.setting_stamp();

create or replace function private.setting_saved() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  was jsonb := case tg_op when 'UPDATE' then old.value end;
begin
  if current_setting('rately.quiet', true) is distinct from 'on'
     and exists (select 1 from public.shops s where s.id = new.shop_id and s.status <> 'setup') then
    perform private.note('setting', new.shop_id, case new.key
        when 'look' then 'Changed the look' when 'words' then 'Changed the words' when 'effect' then 'Changed the effects'
        when 'reviews_page' then 'Changed the reviews page' when 'retention' then 'Changed how long reviews are kept'
        when 'order_types' then 'Changed the QR codes'
        when 'ai_reports' then case when new.value ->> 'enabled' = 'false' then 'Turned AI reports off' else 'Turned AI reports on' end
        when 'customers' then case when new.value ->> 'send' = 'false' then 'Turned messages to customers off' else 'Turned messages to customers on' end
        when 'tables' then 'Changed the Tables page'
        else case when new.key like 'floor:%' then 'Changed the tables' else 'Changed the questions' end end,
      case when new.key like 'floor:%' then coalesce((select b.name from public.branches b where 'floor:' || b.id = new.key), '')
        else private.change_text(new.key, was, new.value) end, private.part_of(new.key));
  end if;
  return null;
end;
$$;
drop trigger if exists setting_saved on public.site_settings;
create trigger setting_saved after insert or update on public.site_settings
  for each row execute function private.setting_saved();

-- the ratings of a deleted question go (a copy is kept 14 days, see private.removed)
create or replace function private.erase_question(the_shop uuid, question text) returns int
language plpgsql security definer set search_path = '' as $$
declare
  gone int;
begin
  if question not in ('q4', 'q5') then
    raise exception 'only an added question (q4, q5) can be cleared';
  end if;
  insert into private.removed (shop_id, kind, data) values (the_shop, 'rating', jsonb_build_object('question', question));
  execute format('insert into private.removed (shop_id, kind, data)
                  select shop_id, ''rating'', jsonb_build_object(''id'', id, ''question'', %1$L, ''stars'', %1$I, ''reason'', reasons -> %1$L)
                  from public.reviews where shop_id = $1 and %1$I is not null', question) using the_shop;
  execute format('update public.reviews set %1$I = null, reasons = nullif(reasons - %1$L, ''{}''::jsonb)
                  where shop_id = $1 and (%1$I is not null or reasons ? %1$L)', question) using the_shop;
  get diagnostics gone = row_count;
  return gone;
end;
$$;
-- Settings > Questions in the shop's own site: an owner only deletes an added question nobody rated yet
create or replace function public.clear_question_ratings(question text) returns int
language plpgsql security definer set search_path = '' as $$
declare
  shop uuid := public.app_shop();
  rated boolean;
begin
  if shop is null or not public.can_save_setting('questions') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if question is null or question not in ('q4', 'q5') then
    raise exception 'only an added question (q4, q5) can be cleared';
  end if;
  execute format('select exists (select 1 from public.reviews where shop_id = $1 and %I is not null)', question) into rated using shop;
  if rated then
    raise exception 'Only Rately can delete a question that customers have rated (it erases their ratings).';
  end if;
  return private.erase_question(shop, question);
end;
$$;

-- a shop that can be worked on, locked so two saves wait for each other
create or replace function private.the_shop(shop uuid, variadic statuses text[] default '{active,suspended}') returns public.shops
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
begin
  select * into s from public.shops where id = shop for update;
  if s.id is null then
    raise exception 'This shop no longer exists.';
  end if;
  if s.status <> all (statuses) then
    raise exception '% is %.', s.name, case s.status when 'setup' then 'still in setup' else s.status end;
  end if;
  return s;
end;
$$;

-- Saves an editing page of a shop.
--   part     look | words | questions | effects | reviews | kinds | data | ai | tables      (settings, by their key)
--            billing { price, period } | details { name, type, country, zone, owner, phone, speaks, notes }   (the shop)
--   changes  { key: value, … }: only those keys
--   seen     when the page was loaded: a change somebody else saved after it isn't overwritten
-- → { "at": … } | { "conflict": { who, role, what, more, at } }
create or replace function public.superadmin_save(shop uuid, part text, changes jsonb, seen timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
  newer private.activity%rowtype;
  allowed text[] := case part
    when 'look' then array['look'] when 'words' then array['words'] when 'questions' then array['questions', 'fields']
    when 'effects' then array['effect'] when 'reviews' then array['reviews_page'] when 'kinds' then array['order_types']
    when 'data' then array['retention'] when 'ai' then array['ai_reports'] when 'tables' then array['tables']
    when 'customers' then array['customers']
    when 'billing' then array['price', 'period'] when 'details' then array['name', 'type', 'country', 'zone', 'owner', 'phone', 'speaks', 'notes'] end;
  item record;
  was jsonb;
  more text;
begin
  if part = 'billing' then perform private.need('billing'); else perform private.need(); end if;
  if allowed is null or exists (select 1 from jsonb_object_keys(changes) k where k <> all (allowed)) then
    raise exception 'Nothing to save there.';
  end if;
  s := private.the_shop(shop);
  if seen is not null then
    select * into newer from private.activity a
    where a.shop_id = shop and (a.part = superadmin_save.part or a.what = 'Restored from a backup') and a.at > seen and a.who is distinct from auth.uid()
    order by a.id desc limit 1;
    if newer.id is not null then
      return jsonb_build_object('conflict', jsonb_build_object('who', newer.who_name, 'role', newer.who_role, 'what', newer.what, 'more', newer.more, 'at', newer.at));
    end if;
  end if;

  if part in ('billing', 'details') then
    was := jsonb_build_object('price', s.price, 'period', s.period, 'name', s.name, 'type', s.business_type, 'country', s.country_code,
      'zone', s.time_zone, 'owner', s.owner_name, 'phone', s.owner_phone, 'speaks', s.speaks, 'notes', coalesce(s.notes, ''));
    if part = 'billing' then
      more := '$' || coalesce(trim_scale(s.price)::text, '–') || ' a ' || s.period || ' → $' || trim_scale(coalesce((changes ->> 'price')::numeric, s.price)) || ' a ' || coalesce(changes ->> 'period', s.period);
    else
      select string_agg(case n.key when 'notes' then 'Notes' when 'speaks' then null
          else n.name || ': ' || coalesce(nullif(was ->> n.key, ''), 'none') || ' → ' || coalesce(nullif(changes ->> n.key, ''), 'none') end, ', ' order by n.ord) into more
      from (values (1, 'name', 'Name'), (2, 'type', 'Type'), (3, 'country', 'Country'), (4, 'zone', 'Time zone'), (5, 'owner', 'Owner'), (6, 'phone', 'WhatsApp'), (7, 'notes', 'Notes')) n(ord, key, name)
      where changes ? n.key and changes ->> n.key is distinct from was ->> n.key;
    end if;
    update public.shops set
      price = coalesce((changes ->> 'price')::numeric, price), period = coalesce(changes ->> 'period', period),
      name = coalesce(nullif(btrim(changes ->> 'name'), ''), name), business_type = coalesce(changes ->> 'type', business_type),
      country_code = coalesce(changes ->> 'country', country_code), time_zone = coalesce(changes ->> 'zone', time_zone),
      owner_name = coalesce(btrim(changes ->> 'owner'), owner_name), owner_phone = coalesce(btrim(changes ->> 'phone'), owner_phone),
      speaks = coalesce(changes ->> 'speaks', speaks), notes = case when changes ? 'notes' then nullif(btrim(changes ->> 'notes'), '') else notes end
    where id = shop;
    if nullif(more, '') is not null then
      perform private.note('setting', shop, case part when 'billing' then 'Changed the price' else 'Changed the details' end, more, part);
    end if;
    return jsonb_build_object('at', clock_timestamp());
  end if;

  if part = 'questions' and changes ? 'questions' then
    -- a deleted question takes its ratings with it (the page asked first)
    for item in
      select k.key from public.site_settings st, jsonb_array_elements(case when jsonb_typeof(st.value) = 'array' then st.value else '[]' end) q(v),
           lateral (select q.v ->> 'key' as key) k
      where st.shop_id = shop and st.key = 'questions' and k.key in ('q4', 'q5')
        and not exists (select 1 from jsonb_array_elements(changes -> 'questions') n(v) where n.v ->> 'key' = k.key)
    loop
      perform private.erase_question(shop, item.key);
    end loop;
  end if;
  for item in select e.key, e.value from jsonb_each(changes) e loop
    insert into public.site_settings as st (shop_id, key, value)
    -- (the owner's own choices of the reviews page, its comments and names, are never sent here: they stay)
    values (shop, item.key, item.value)
    on conflict (shop_id, key) do update
      set value = case when st.key = 'reviews_page' and jsonb_typeof(st.value) = 'object' then st.value || excluded.value else excluded.value end;
  end loop;
  return jsonb_build_object('at', clock_timestamp());
end;
$$;


-- ════ A NEW SHOP ═════════════════════════════════════════════════════════════════════════════════════
-- Keeps a new shop's form (step 1 on): the shop is in the list, in setup, and takes no reviews. → { id, slug }
create or replace function public.superadmin_keep_shop(typed jsonb, shop uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
  is_new boolean := shop is null;
begin
  perform private.need();
  if not is_new then
    perform private.the_shop(shop, 'setup');
  end if;
  begin
    if is_new then
      insert into public.shops (slug, name, status) values (typed ->> 'slug', btrim(typed ->> 'name'), 'setup') returning id into shop;
    end if;
    update public.shops set
      slug = typed ->> 'slug', name = btrim(typed ->> 'name'), business_type = coalesce(typed ->> 'type', business_type),
      country_code = coalesce(typed ->> 'country', country_code), time_zone = coalesce(typed ->> 'zone', time_zone),
      owner_name = coalesce(btrim(typed ->> 'owner'), ''), owner_phone = coalesce(btrim(typed ->> 'phone'), ''),
      price = case when typed ->> 'price' ~ '^[0-9]+(\.[0-9]+)?$' and (typed ->> 'price')::numeric > 0 then round((typed ->> 'price')::numeric, 2) end,
      period = coalesce(typed ->> 'period', period), setup = typed - 'password' - 'id'
    where id = shop returning * into s;
  exception
    when unique_violation then raise exception 'Another shop has this address.';
    when check_violation then raise exception 'Check the name and the address.';
  end;
  if is_new then
    perform private.note('shop', shop, 'Started a new shop', s.slug);
  end if;
  return jsonb_build_object('id', s.id, 'slug', s.slug);
end;
$$;

-- The last step, before its logins are made: its branches and settings from the form. Can be done again.
--   branches [{ name, code }], the first is the main one; settings { look, questions, fields, … }
-- → its branches [{ id, code, name }]
create or replace function public.superadmin_build_shop(shop uuid, branches jsonb, settings jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need();
  perform private.the_shop(shop, 'setup');
  if jsonb_array_length(branches) not between 1 and 10 then
    raise exception 'A new shop starts with 1 to 10 branches.';
  end if;
  update public.branches b set name = btrim(branches -> 0 ->> 'name') where b.shop_id = shop and b.is_default;
  begin
    insert into public.branches as b (shop_id, code, name)
    select shop, n.v ->> 'code', btrim(n.v ->> 'name') from jsonb_array_elements(branches) with ordinality n(v, pos) where n.pos > 1
    on conflict (shop_id, code) do update set name = excluded.name;
  exception when check_violation or cardinality_violation then
    raise exception 'Check the branches'' names and link names.';
  end;
  -- (a branch from an earlier try that isn't in the form any more)
  delete from public.branches b where b.shop_id = shop and not b.is_default
    and not exists (select 1 from jsonb_array_elements(branches) n(v) where n.v ->> 'code' = b.code)
    and not exists (select 1 from auth.users u where u.raw_app_meta_data ->> 'branch_id' = b.id::text);
  insert into public.site_settings (shop_id, key, value)
  select shop, e.key, e.value from jsonb_each(settings) e
  where e.key in ('look', 'words', 'questions', 'fields', 'effect', 'reviews_page', 'order_types')
  on conflict (shop_id, key) do update set value = excluded.value;
  return (select jsonb_agg(jsonb_build_object('id', b.id, 'code', b.code, 'name', b.name) order by b.is_default desc, b.created_at)
          from public.branches b where b.shop_id = shop);
end;
$$;

-- a payment as it reads in the log
create or replace function private.payment_text(p public.shop_payments) returns text
language sql stable set search_path = '' as $$
  select concat_ws(', ', '$' || to_char(p.amount, 'FM999,999,990.00'),
    case p.method when 'whish' then 'Whish' when 'omt' then 'OMT' when 'bank' then 'Bank transfer' when 'card' then 'Card' when 'cash' then 'Cash' else 'Other' end,
    'paid until ' || to_char(p.until, 'FMDD Mon YYYY'))
$$;

-- Goes live: with its owner's login made and its first payment { on, method, amount, until }
create or replace function public.superadmin_go_live(shop uuid, payment jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
  p public.shop_payments;
begin
  perform private.need();
  s := private.the_shop(shop, 'setup');
  if not exists (select 1 from auth.users u where u.raw_app_meta_data ->> 'shop_id' = shop::text and u.raw_app_meta_data ->> 'role' = 'owner') then
    raise exception 'Make the owner''s login first.';
  end if;
  if s.price is null then
    raise exception 'Type its price first.';
  end if;
  insert into public.shop_payments (shop_id, paid_on, method, amount, until, note)
  values (shop, (payment ->> 'on')::date, payment ->> 'method', (payment ->> 'amount')::numeric, (payment ->> 'until')::date, 'First payment')
  returning * into p;
  update public.shops set status = 'active', paid_until = p.until, setup = null, created_at = now() where id = shop;
  perform private.note('shop', shop, 'Put a new shop live', s.slug);
  perform private.note('payment', shop, 'Recorded a payment', private.payment_text(p));
end;
$$;


-- ════ SUSPEND, DELETE, RESTORE ═══════════════════════════════════════════════════════════════════════
-- signs out everybody of a shop (or one account): at once (app_shop() above)
create or replace function private.sign_out(the_shop uuid default null, account uuid default null) returns void
language sql security definer set search_path = '' as $$
  delete from auth.sessions s using auth.users u
  where u.id = s.user_id and (u.id = account or u.raw_app_meta_data ->> 'shop_id' = the_shop::text)
$$;

create or replace function public.superadmin_set_status(shop uuid, to_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
begin
  perform private.need();
  s := private.the_shop(shop);
  if to_status not in ('active', 'suspended') or s.status = to_status then
    return;
  end if;
  if to_status = 'active' and s.paid_until < (now() at time zone s.time_zone)::date then
    raise exception 'Its paid time is over: record a payment to turn it back on.';
  end if;
  update public.shops set status = to_status where id = shop;
  if to_status = 'suspended' then
    perform private.sign_out(shop);
    perform private.note('shop', shop, 'Suspended the shop', 'Active → Suspended');
  else
    perform private.note('shop', shop, 'Turned the shop back on', 'Suspended → Active');
  end if;
end;
$$;

-- typed: the shop's name, typed again. One in setup never went live: it goes for good, with its logins.
create or replace function public.superadmin_delete_shop(shop uuid, typed text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
begin
  perform private.need();
  s := private.the_shop(shop, 'setup', 'active', 'suspended');
  if s.status = 'setup' then
    delete from auth.users u where u.raw_app_meta_data ->> 'shop_id' = shop::text and u.raw_app_meta_data ->> 'role' in ('owner', 'branch', 'custom');
    delete from public.shops where id = shop;
    perform private.note('shop', null, 'Deleted a shop in setup', s.name);
    return;
  end if;
  if btrim(typed) is distinct from s.name then
    raise exception 'Type the shop''s name to delete it.';
  end if;
  update public.shops set status = 'deleted', status_before = s.status, deleted_at = now() where id = shop;
  perform private.sign_out(shop);
  perform private.note('shop', shop, 'Deleted the shop', 'Erased for good after 30 days');
end;
$$;
create or replace function public.superadmin_restore_shop(shop uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
begin
  perform private.need();
  s := private.the_shop(shop, 'deleted');
  update public.shops set status = coalesce(s.status_before, 'suspended'), status_before = null, deleted_at = null where id = shop;
  perform private.note('shop', shop, 'Restored the shop', 'Deleted → ' || initcap(coalesce(s.status_before, 'suspended')));
end;
$$;


-- ════ BRANCHES ════════════════════════════════════════════════════════════════════════════════════════
create or replace function public.superadmin_add_branch(shop uuid, branch_name text, branch_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.branches;
begin
  perform private.need();
  perform private.the_shop(shop);
  begin
    insert into public.branches (shop_id, code, name) values (shop, branch_code, btrim(branch_name)) returning * into b;
  exception
    when unique_violation then raise exception 'Another branch has this link name.';
    when check_violation then raise exception 'Check the name and the link name.';
  end;
  perform private.note('branch', shop, 'Added a branch', b.name);
  return jsonb_build_object('id', b.id, 'code', b.code, 'name', b.name);
end;
$$;
create or replace function public.superadmin_change_branch(branch uuid, branch_name text default null, is_open boolean default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  b public.branches;
begin
  perform private.need();
  select * into b from public.branches where id = branch for update;
  perform private.the_shop(b.shop_id);
  if b.is_default and is_open is false then
    raise exception 'The main branch stays open.';
  end if;
  update public.branches set name = coalesce(nullif(btrim(branch_name), ''), name), active = coalesce(is_open, active) where id = branch;
  if nullif(btrim(branch_name), '') <> b.name then
    perform private.note('branch', b.shop_id, 'Renamed a branch', '“' || b.name || '” → “' || btrim(branch_name) || '”');
  end if;
  if is_open <> b.active then
    perform private.note('branch', b.shop_id, case when is_open then 'Reopened a branch' else 'Closed a branch' end, b.name);
  end if;
end;
$$;
-- with its reviews; not the main one, nor one whose manager still has a login
create or replace function public.superadmin_delete_branch(branch uuid, typed text) returns int
language plpgsql security definer set search_path = '' as $$
declare
  b public.branches;
  gone int;
begin
  perform private.need();
  select * into b from public.branches where id = branch for update;
  perform private.the_shop(b.shop_id);
  if b.is_default then
    raise exception 'The main branch can''t be deleted.';
  end if;
  if exists (select 1 from auth.users u where u.raw_app_meta_data ->> 'branch_id' = branch::text) then
    raise exception 'Remove its login first.';
  end if;
  if btrim(typed) is distinct from b.name then
    raise exception 'Type the branch''s name to delete it.';
  end if;
  delete from public.reviews where branch_id = branch;
  get diagnostics gone = row_count;
  delete from public.branches where id = branch;
  perform private.note('branch', b.shop_id, 'Deleted a branch', b.name || ', ' || gone || case gone when 1 then ' review' else ' reviews' end);
  return gone;
end;
$$;


-- ════ PAYMENTS ════════════════════════════════════════════════════════════════════════════════════════
-- the shop is paid until the last day any of its payments covers
create or replace function private.count_payments(the_shop uuid) returns void
language sql security definer set search_path = '' as $$
  update public.shops set paid_until = (select max(p.until) from public.shop_payments p where p.shop_id = the_shop) where id = the_shop
$$;
-- payment { id (to change one), on, method, amount, until, note }; turn_on: a suspended shop is on again. → its id
create or replace function public.superadmin_save_payment(shop uuid, payment jsonb, turn_on boolean default false) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
  p public.shop_payments;
  changed uuid := nullif(payment ->> 'id', '')::uuid;
begin
  perform private.need('billing');
  s := private.the_shop(shop);
  if coalesce((payment ->> 'amount')::numeric, 0) <= 0 then
    raise exception 'Type the amount.';
  end if;
  if changed is null then
    insert into public.shop_payments (shop_id, paid_on, method, amount, until, note)
    values (shop, (payment ->> 'on')::date, payment ->> 'method', (payment ->> 'amount')::numeric, (payment ->> 'until')::date, nullif(btrim(payment ->> 'note'), ''))
    returning * into p;
  else
    update public.shop_payments v set paid_on = (payment ->> 'on')::date, method = payment ->> 'method', amount = (payment ->> 'amount')::numeric,
      until = (payment ->> 'until')::date, note = nullif(btrim(payment ->> 'note'), '')
    where v.id = changed and v.shop_id = shop returning * into p;
    if p.id is null then
      raise exception 'This payment no longer exists.';
    end if;
  end if;
  perform private.count_payments(shop);
  perform private.note('payment', shop, case when changed is null then 'Recorded a payment' else 'Changed a payment' end, private.payment_text(p));
  if turn_on and s.status = 'suspended' then
    update public.shops set status = 'active' where id = shop;
    perform private.note('shop', shop, 'Turned the shop back on', 'Suspended → Active');
  end if;
  return p.id;
end;
$$;
create or replace function public.superadmin_delete_payment(payment uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.shop_payments;
begin
  perform private.need('billing');
  delete from public.shop_payments where id = payment returning * into p;
  if p.id is null then
    raise exception 'This payment no longer exists.';
  end if;
  perform private.count_payments(p.shop_id);
  perform private.note('payment', p.shop_id, 'Deleted a payment', private.payment_text(p));
end;
$$;


-- ════ REVIEWS: CLEARING AND TAKING OUT ════════════════════════════════════════════════════════════════
-- what is deleted is kept 14 days in private.removed (007 restores it); not what the shop's own "keep reviews for"
-- deletes, nor an erased shop: those are meant to go
create or replace function private.keep_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('rately.for_good', true) = 'on' then
    return null;
  end if;
  insert into private.removed (shop_id, kind, data) select o.shop_id, tg_argv[0], to_jsonb(o) from gone o;
  return null;
end;
$$;
drop trigger if exists reviews_removed on public.reviews;
create trigger reviews_removed after delete on public.reviews referencing old table as gone
  for each statement execute function private.keep_removed('review');
drop trigger if exists ai_reports_removed on public.ai_reports;
create trigger ai_reports_removed after delete on public.ai_reports referencing old table as gone
  for each statement execute function private.keep_removed('report');

-- Clears a shop's reviews from one day to another (its own days, both included). typed: the shop's name.
create or replace function public.superadmin_clear_reviews(shop uuid, from_day date, to_day date, branch uuid, typed text) returns int
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
  gone int;
begin
  perform private.need();
  s := private.the_shop(shop);
  if btrim(typed) is distinct from s.name then
    raise exception 'Type the shop''s name to clear them.';
  end if;
  delete from public.reviews r
  where r.shop_id = shop and (branch is null or r.branch_id = branch)
    and (from_day is null or r.created_at >= from_day::timestamp at time zone s.time_zone)
    and (to_day is null or r.created_at < (to_day + 1)::timestamp at time zone s.time_zone);
  get diagnostics gone = row_count;
  perform private.note('data', shop, 'Cleared reviews', concat_ws(', ', gone || case gone when 1 then ' review' else ' reviews' end,
    case when from_day is null then 'until ' || to_char(to_day, 'FMDD Mon YYYY') else 'from ' || to_char(from_day, 'FMDD Mon YYYY') end,
    (select b.name from public.branches b where b.id = branch)));
  return gone;
end;
$$;

-- A shop's reviews for a file, oldest first, 1,000 at a time (after: the last id of the page before). Only full
-- control; the first page adds a line in the log.
create or replace function public.superadmin_review_rows(shop uuid, from_day date default null, to_day date default null, branch uuid default null,
                                                         after_at timestamptz default null, after_id uuid default null, why text default 'its reviews') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
begin
  perform private.need();
  select * into s from public.shops where id = shop;
  if after_id is null then
    perform private.note('data', shop, 'Exported ' || left(why, 60));
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(v) - 'device_id' - 'shop_id' order by v.created_at, v.id), '[]')
    from (select r.* from public.reviews r
      where r.shop_id = shop and (branch is null or r.branch_id = branch)
        and (from_day is null or r.created_at >= from_day::timestamp at time zone s.time_zone)
        and (to_day is null or r.created_at < (to_day + 1)::timestamp at time zone s.time_zone)
        and (after_id is null or (r.created_at, r.id) > (after_at, after_id))
      order by r.created_at, r.id limit 1000) v);
end;
$$;
-- a file made from what is already on the page (subscriptions, payments, the log): only its line
create or replace function public.superadmin_exported(what text, shop uuid default null, more text default 'CSV file') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need();
  perform private.note('data', shop, 'Exported ' || left(what, 60), left(more, 100));
end;
$$;


-- ════ LOGINS ══════════════════════════════════════════════════════════════════════════════════════════
-- (made and changed by the server function admin-accounts, which holds Supabase's secret key)
-- one email is one login, in one shop: who uses it already ('' = nobody). but: the login being changed
create or replace function public.superadmin_email_user(email text, but uuid default null) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  u auth.users%rowtype;
begin
  perform private.need();
  select * into u from auth.users v where lower(v.email) = lower(btrim(superadmin_email_user.email)) and v.id is distinct from but limit 1;
  return case when u.id is null then ''
    when u.raw_app_meta_data ->> 'role' = 'superadmin' then 'an admin of this site'
    else coalesce((select s.name from public.shops s where s.id::text = u.raw_app_meta_data ->> 'shop_id'), 'an account without a role') end;
end;
$$;
-- the server function's line in the log, for the admin who asked; signs the account out when its login changed
create or replace function public.account_changed(by uuid, kind text, shop uuid, what text, more text, device text, ip text, signed_out uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if signed_out is not null then
    perform private.sign_out(account => signed_out);
  end if;
  perform private.note(kind, shop, what, more, by => by, from_device => private.device_name(device), from_ip => ip);
end;
$$;
revoke all on function public.account_changed(uuid, text, uuid, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.account_changed(uuid, text, uuid, text, text, text, text, uuid) to service_role;


-- the passwords of the shops' logins, to send again when somebody forgets theirs. admin-accounts locks and opens them with
-- Supabase's secret key, which isn't in the database: a copy of the database shows none.
create table if not exists private.login_passwords (
  user_id uuid primary key references auth.users (id) on delete cascade,
  locked text not null
);
create or replace function public.keep_password(login uuid, locked text) returns void
language sql security definer set search_path = '' as $$
  insert into private.login_passwords as p (user_id, locked) values (login, keep_password.locked)
  on conflict (user_id) do update set locked = excluded.locked
$$;
create or replace function public.kept_password(login uuid) returns text
language sql stable security definer set search_path = '' as $$
  select p.locked from private.login_passwords p where p.user_id = login
$$;
revoke all on function public.keep_password(uuid, text), public.kept_password(uuid) from public, anon, authenticated;
grant execute on function public.keep_password(uuid, text), public.kept_password(uuid) to service_role;


-- ════ THE SHOPS' OWN SITES ════════════════════════════════════════════════════════════════════════════
-- the shop opened at <slug>.rately.com: also its look, words and order types. A deleted one reads as paused.
create or replace function public.shop_for_site(shop_slug text)
returns table (id uuid, name text, status text, country_code text, settings jsonb)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, case s.status when 'deleted' then 'suspended' else s.status end, s.country_code,
         coalesce((select jsonb_object_agg(st.key, st.value) from public.site_settings st
                   where st.shop_id = s.id and st.key in ('questions', 'fields', 'effect', 'reviews_page', 'look', 'words', 'order_types')), '{}'::jsonb)
  from public.shops s where s.slug = lower(btrim(shop_slug))
$$;


-- ════ LOGO FILES ══════════════════════════════════════════════════════════════════════════════════════
-- Supabase Storage, bucket "logos" (open to read, so guests' phones keep them): <shop id>/<name>.webp. Only full control
-- adds or removes one.
do $$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'No Supabase Storage here: logos can''t be uploaded.';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('logos', 'logos', true, 1048576, array['image/webp', 'image/png'])
  on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'super admin reads logos') then
    create policy "super admin reads logos" on storage.objects for select to authenticated
      using (bucket_id = 'logos' and (select public.superadmin_level()) = 'full');
    create policy "super admin adds logos" on storage.objects for insert to authenticated
      with check (bucket_id = 'logos' and (select public.superadmin_level()) = 'full');
    create policy "super admin removes logos" on storage.objects for delete to authenticated
      using (bucket_id = 'logos' and (select public.superadmin_level()) = 'full');
  end if;
end;
$$;


-- ════ WHO MAY CALL WHAT ═══════════════════════════════════════════════════════════════════════════════
-- superadmin_*: signed-in accounts only (each checks the level itself); private: nobody from outside
do $$
declare
  f record;
begin
  for f in select p.oid::regprocedure as name from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'superadmin\_%' loop
    execute format('revoke all on function %s from public, anon', f.name);
    execute format('grant execute on function %s to authenticated', f.name);
  end loop;
  for f in select p.oid::regprocedure as name from pg_proc p
           where p.pronamespace = 'private'::regnamespace and p.proname <> 'note_signin' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.name);
  end loop;
end;
$$;
revoke all on all tables in schema private from public, anon, authenticated;
alter table private.removed enable row level security;
alter table private.rately enable row level security;
alter table private.admin_sessions enable row level security;
alter table private.admin_codes enable row level security;
alter table private.admin_tries enable row level security;
alter table private.admin_changes enable row level security;
alter table private.activity enable row level security;
alter table private.login_passwords enable row level security;

commit;
