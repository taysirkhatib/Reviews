-- DATABASE SET-UP: run this whole file in the SQL Editor of each company's own Supabase project, then run
-- roles.sql (who may sign in and what they may see). Both files are safe to run again: an existing project
-- keeps its reviews, and picks up anything new (like branches).
--
-- QUESTION COLUMNS: one "int check (… between 1 and 5)" column per question in src/config/questions.js,
-- named exactly like its key. Blend's are speed, staff and coffee: for another company, replace those three
-- lines below with its own keys before running this file the first time. To add a question to a live
-- project later:
--   alter table public.reviews add column <key> int check (<key> between 1 and 5);


-- ─── BRANCHES ───────────────────────────────────────────────────────────────────────────────────────
-- Every review belongs to one branch (store). A company with one store simply has one: "Main branch",
-- created below. Add, rename and close branches in the website's Settings page (admins).
--   code       the short name in the branch's review link: https://your-site/?branch=<code>
--              (the link without ?branch= is the default branch, so old QR codes keep working)
--   active     false = closed: its link stops taking reviews, its history stays
--   is_default the branch for links without ?branch= (exactly one; it can't be closed)
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  code text not null unique check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(code) between 2 and 40),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  active boolean not null default true,
  is_default boolean not null default false,
  check (active or not is_default)
);
create unique index if not exists branches_one_default on public.branches (is_default) where is_default;

insert into public.branches (code, name, is_default)
select 'main', 'Main branch', true
where not exists (select 1 from public.branches where is_default);

alter table public.branches enable row level security;


-- ─── SITE SETTINGS ──────────────────────────────────────────────────────────────────────────────────
-- Settings an admin changes in the website. Today one: "questions" (Settings > Questions), how the
-- questions read: [{ key, label, short, icon, required }, …] in the order shown. Which questions exist is
-- still src/config/questions.js (each is a column below); [] or no row = the file's wording.
-- Everyone may read (the rating page needs it); only admins may change it (roles.sql).
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null check (pg_column_size(value) <= 20000),
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "anyone can read settings" on public.site_settings;
create policy "anyone can read settings" on public.site_settings
  for select to anon, authenticated using (true);


-- ─── REVIEWS ────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  overall int not null check (overall between 1 and 5),
  -- question columns (keys from src/config/questions.js)
  coffee int check (coffee between 1 and 5),
  speed int check (speed between 1 and 5),
  staff int check (staff between 1 and 5),
  comment text check (char_length(comment) <= 1000),
  contact_name text check (char_length(contact_name) <= 80),
  contact_phone text check (char_length(contact_phone) <= 30),
  contacted boolean not null default false
);

-- columns added after the first version (kept separate so existing projects get them too)
alter table public.reviews add column if not exists device_id uuid;
alter table public.reviews add column if not exists branch_id uuid references public.branches (id);

-- reviews from before branches existed belong to the default branch
update public.reviews set branch_id = (select id from public.branches where is_default) where branch_id is null;
alter table public.reviews alter column branch_id set not null;

alter table public.reviews enable row level security;

-- Customers may only add a rating. Who may read / update / delete is decided in roles.sql.
drop policy if exists "customers can submit" on public.reviews;
create policy "customers can submit" on public.reviews
  for insert to anon, authenticated with check (contacted = false);

-- Speed: the dashboard asks for "reviews between two dates (of one branch), newest first".
create index if not exists reviews_created_at_idx on public.reviews (created_at desc);
create index if not exists reviews_branch_recent_idx on public.reviews (branch_id, created_at desc);
create index if not exists reviews_device_recent_idx on public.reviews (device_id, created_at desc);


-- ─── TABLE ACCESS ───────────────────────────────────────────────────────────────────────────────────
-- Newer Supabase projects don't grant it automatically ("permission denied for table …"). The row rules
-- (here and in roles.sql) still decide which rows each account sees.
grant usage on schema public to anon, authenticated;
grant insert on public.reviews to anon, authenticated;
grant select, update, delete on public.reviews to authenticated;
grant select, insert, update on public.branches to authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;
-- the admin-accounts server function (supabase/functions) checks a branch exists before giving it a login
grant usage on schema public to service_role;
grant select on public.branches to service_role;


-- ─── THE RATING PAGE'S BRANCH ───────────────────────────────────────────────────────────────────────
-- The rating page opened from a branch's QR code (?branch=<code>) looks its branch up here, to show its name
-- and save the rating under it. Customers can look up one code at a time; they can't list the branches.
create or replace function public.branch_for_rating(branch_code text)
returns table (id uuid, name text, active boolean)
language sql stable security definer set search_path = public as $$
  select b.id, b.name, b.active from public.branches b where b.code = lower(btrim(branch_code))
$$;
revoke all on function public.branch_for_rating(text) from public;
grant execute on function public.branch_for_rating(text) to anon, authenticated;


-- ─── LIVE DASHBOARD ─────────────────────────────────────────────────────────────────────────────────
-- Push new reviews to the dashboard the moment they arrive (without it, it checks every minute).
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reviews') then
    alter publication supabase_realtime add table public.reviews;
  end if;
end;
$$;


-- ─── EVERY NEW RATING: branch + SPAM PROTECTION ─────────────────────────────────────────────────────
-- Each phone's browser keeps a random anonymous device id (src/customer/lib/device.js) and sends it
-- with every rating. Before saving, the database:
--   * files the rating under its branch (the default branch when none is given) and refuses closed or
--     unknown branches
--   * refuses a 4th rating from the same device within 1 hour (keep in step with RATINGS_PER_HOUR in
--     src/config/settings.js)
--   * refuses more than 40 ratings in any 10 minutes at one branch (flood protection against bots)
create or replace function public.check_review_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  target public.branches%rowtype;
begin
  -- the server sets the time, so nobody can back-date a rating to slip past the limits
  new.created_at := now();

  if new.branch_id is null then
    select * into target from public.branches where is_default;
  else
    select * into target from public.branches where id = new.branch_id;
  end if;
  if target.id is null then
    raise exception 'unknown_branch';
  end if;
  if not target.active then
    raise exception 'branch_closed';
  end if;
  new.branch_id := target.id;

  if new.device_id is null then
    raise exception 'missing_device';
  end if;

  -- one device at a time, so two ratings sent at the same moment can't both slip through
  perform pg_advisory_xact_lock(hashtext(new.device_id::text));

  if (select count(*) from public.reviews
      where device_id = new.device_id and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate_limit_device';
  end if;

  if (select count(*) from public.reviews
      where branch_id = new.branch_id and created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'rate_limit_shop';
  end if;

  return new;
end;
$$;

drop trigger if exists reviews_limits on public.reviews;
create trigger reviews_limits before insert on public.reviews
  for each row execute function public.check_review_limits();
