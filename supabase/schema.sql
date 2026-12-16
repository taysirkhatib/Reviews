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
-- questions read: [{ key, label, labelAr, short, icon, required, reasons, reasonsAr }, …] in the order shown. Which questions exist is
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
-- after a low rating: "What was wrong?" (one pick per question that has choices, e.g. {"coffee": "Too bitter"};
-- the choices are in src/config/questions.js and Settings > Questions) and "What was your order?"
alter table public.reviews add column if not exists reasons jsonb check (
  reasons is null or (jsonb_typeof(reasons) = 'object' and pg_column_size(reasons) <= 1000
    and not jsonb_path_exists(reasons, '$.* ? (@.type() != "string")')));
alter table public.reviews add column if not exists order_details text check (char_length(order_details) <= 80);
-- which QR code the rating came from: in-house or takeaway / delivery (src/config/orderTypes.js); null = a link
-- without a type (QR codes printed before). Adding a type: add its key to this list too.
alter table public.reviews add column if not exists order_type text;
alter table public.reviews drop constraint if exists reviews_order_type_check;
alter table public.reviews add constraint reviews_order_type_check check (order_type in ('inhouse', 'takeaway'));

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
grant select, delete on public.reviews to authenticated;
-- Once a review is in, the dashboard may only tick "contacted": nobody signed in can change its stars,
-- comment, contact details, branch or time (otherwise a branch account could raise its own ratings).
revoke update on public.reviews from authenticated;
grant update (contacted) on public.reviews to authenticated;
grant select, insert, update on public.branches to authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;
-- Older Supabase projects gave the public (anon) key every right on new tables. The row rules already
-- block it, but take back what the website never uses, so one forgotten rule can't open anything up.
revoke select, update, delete, truncate, references, trigger on public.reviews from anon;
revoke all on public.branches from anon;
revoke insert, update, delete, truncate, references, trigger on public.site_settings from anon;
revoke delete, truncate, references, trigger on public.branches, public.site_settings from authenticated;
revoke truncate, references, trigger on public.reviews from authenticated;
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
--   * refuses more than 100 ratings in any 1 hour at one branch (flood protection against bots; keep in step
--     with BRANCH_RATINGS_PER_HOUR in src/config/settings.js)
--   * refuses a phone number that isn't one (the rating page's own check, PHONE_PATTERN in
--     src/core/format.js), so nothing else can be slipped in through it by calling the database directly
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

  if new.contact_phone is not null and new.contact_phone !~ '^\+?[0-9 ()-]{6,20}$' then
    raise exception 'bad_phone';
  end if;

  -- One rating at a time per device and per branch: ratings sent at the same moment are counted one after
  -- another, so a burst can't slip past the limits together. (Always device first, then branch, so two
  -- ratings never wait for each other's lock.)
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

  return new;
end;
$$;

drop trigger if exists reviews_limits on public.reviews;
create trigger reviews_limits before insert on public.reviews
  for each row execute function public.check_review_limits();


-- ─── SUGGESTIONS & COMPLAINTS (the page at /#/feedback) ───────────────────────────────────────────────
-- A customer picks "Suggestion" or "Complaint", writes it (5–300 characters) and may say how much it matters
-- (level). Staff read them in the dashboard's FEEDBACK tab and tick them handled. Settings > Feedback page
-- changes the page's words or switches it off. Same spam limits as ratings, per device and per branch.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  branch_id uuid not null references public.branches (id),
  kind text not null check (kind in ('suggestion', 'complaint')),
  message text not null check (char_length(btrim(message)) between 5 and 300),
  level text check (char_length(level) <= 40),
  device_id uuid,
  handled boolean not null default false
);
alter table public.feedback enable row level security;

-- Customers may only send one. Who may read / tick / delete is decided in roles.sql.
drop policy if exists "customers can send feedback" on public.feedback;
create policy "customers can send feedback" on public.feedback
  for insert to anon, authenticated with check (handled = false);

create index if not exists feedback_created_at_idx on public.feedback (created_at desc);
create index if not exists feedback_branch_recent_idx on public.feedback (branch_id, created_at desc);
create index if not exists feedback_device_recent_idx on public.feedback (device_id, created_at desc);

grant insert on public.feedback to anon, authenticated;
grant select, delete on public.feedback to authenticated;
revoke update on public.feedback from authenticated;
grant update (handled) on public.feedback to authenticated;
revoke select, update, delete, truncate, references, trigger on public.feedback from anon;
revoke truncate, references, trigger on public.feedback from authenticated;

-- Live: new messages (and ticks from another screen) reach the dashboard's FEEDBACK tab at once
-- (without it, the tab checks every 30 seconds). Each account still only receives what it may read.
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'feedback') then
    alter publication supabase_realtime add table public.feedback;
  end if;
end;
$$;

-- Before saving: the page is switched on, the branch (default when none) is open, the server sets the time,
-- and the limits: 3 messages per device and 50 per branch in any 1 hour.
create or replace function public.check_feedback_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  target public.branches%rowtype;
  page jsonb := (select value from public.site_settings where key = 'feedback_page');
begin
  if jsonb_typeof(page -> 'enabled') = 'boolean' and not (page ->> 'enabled')::boolean then
    raise exception 'feedback_off';
  end if;
  new.created_at := now();
  new.handled := false;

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

  perform pg_advisory_xact_lock(3, hashtext(new.device_id::text));
  perform pg_advisory_xact_lock(4, hashtext(new.branch_id::text));

  if (select count(*) from public.feedback
      where device_id = new.device_id and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate_limit_device';
  end if;
  if (select count(*) from public.feedback
      where branch_id = new.branch_id and created_at > now() - interval '1 hour') >= 50 then
    raise exception 'rate_limit_shop';
  end if;
  return new;
end;
$$;

drop trigger if exists feedback_limits on public.feedback;
create trigger feedback_limits before insert on public.feedback
  for each row execute function public.check_feedback_limits();


-- ─── THE PUBLIC REVIEWS PAGE (/#/reviews) ───────────────────────────────────────────────────────────
-- Customers can't read the reviews table. This gives the page only what it shows, for the whole company (the
-- page always asks for that; branch_code is kept for older copies of the site), and nothing while Settings >
-- Reviews page has it switched off:
--   count, average and the number of 1★…5★ ratings;
--   "What guests love": for each item in Settings (at most 4), how many 4–5★ comments mention one of its words;
--   the comments an admin picked in Settings (at most 16): their stars, words, order and date. No phone
--   numbers, nothing else.
create or replace function public.public_reviews_summary(branch_code text default null)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  page jsonb := coalesce((select value from public.site_settings where key = 'reviews_page'), '{}'::jsonb);
  loves jsonb := case when jsonb_typeof(page -> 'loves') = 'array' then page -> 'loves' else '[]'::jsonb end;
  featured jsonb := case when jsonb_typeof(page -> 'featured') = 'array' then page -> 'featured' else '[]'::jsonb end;
  target uuid;
  result jsonb;
begin
  if jsonb_typeof(page -> 'enabled') = 'boolean' and not (page ->> 'enabled')::boolean then
    return jsonb_build_object('enabled', false);
  end if;
  if nullif(btrim(coalesce(branch_code, '')), '') is not null then
    select b.id into target from public.branches b where b.code = lower(btrim(branch_code));
    if target is null then
      return jsonb_build_object('enabled', true, 'unknown_branch', true);
    end if;
  end if;

  select jsonb_build_object(
    'enabled', true,
    'count', count(*),
    'average', round(avg(r.overall)::numeric, 2),
    'stars', jsonb_build_array(
      count(*) filter (where r.overall = 1), count(*) filter (where r.overall = 2),
      count(*) filter (where r.overall = 3), count(*) filter (where r.overall = 4),
      count(*) filter (where r.overall = 5))
  ) into result
  from public.reviews r
  where target is null or r.branch_id = target;

  result := result || jsonb_build_object('loves', coalesce((
    select jsonb_agg((
      select count(*) from public.reviews v
      where (target is null or v.branch_id = target) and v.overall >= 4 and v.comment is not null
        and exists (
          select 1 from jsonb_array_elements_text(
            case when jsonb_typeof(l.item -> 'words') = 'array' then l.item -> 'words' else '[]'::jsonb end) w(word)
          where char_length(btrim(w.word)) >= 2 and position(lower(btrim(w.word)) in lower(v.comment)) > 0)
    ) order by l.n)
    from jsonb_array_elements(loves) with ordinality l(item, n)
    where l.n <= 4), '[]'::jsonb));

  result := result || jsonb_build_object('comments', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', v.id, 'created_at', v.created_at, 'stars', v.overall, 'comment', v.comment, 'order', v.order_details
    ) order by f.n)
    from jsonb_array_elements(featured) with ordinality f(item, n)
    join public.reviews v on v.id::text = f.item ->> 'id'
    where f.n <= 16 and v.comment is not null and (target is null or v.branch_id = target)), '[]'::jsonb));

  return result;
end;
$$;
revoke all on function public.public_reviews_summary(text) from public;
grant execute on function public.public_reviews_summary(text) to anon, authenticated;


-- ─── KEEP REVIEWS FOR A WHILE, THEN DELETE THEM (Settings > Data) ──────────────────────────────────────
-- Every night the database deletes the reviews (and suggestions / complaints) older than the period chosen
-- in Settings > Data, so it always holds the last 6 months, 1, 2 or 3 years ("Forever" = nothing is deleted).
-- With nothing chosen: 1 year.
-- The choice is saved in site_settings as "retention": { "months": 12 } (0 = forever).
-- The nightly run needs Supabase's scheduler, the pg_cron extension. This file switches it on; if your
-- project refuses, turn it on in Database > Extensions (pg_cron), then run this file again.

-- the period chosen, in months (only the choices Settings offers; anything else counts as 1 year)
create or replace function public.kept_months() returns int
language sql stable set search_path = public as $$
  select coalesce((
    select m::int from (
      select case when jsonb_typeof(value -> 'months') = 'number' then (value ->> 'months')::numeric end as m
      from public.site_settings where key = 'retention'
    ) chosen
    where m in (0, 6, 12, 24, 36)
  ), 12)
$$;

-- a short log of the nightly runs (shown in Settings > Data); only the functions below read it
create table if not exists public.review_cleanups (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  kept_months int not null,
  deleted int not null
);
alter table public.review_cleanups enable row level security;
revoke all on public.review_cleanups from anon, authenticated;

-- deletes the reviews older than the chosen period; returns how many
create or replace function public.delete_old_reviews() returns int
language plpgsql security definer set search_path = public as $$
declare
  months int := public.kept_months();
  gone int := 0;
begin
  if months > 0 then
    delete from public.reviews where created_at < now() - make_interval(months => months);
    get diagnostics gone = row_count;
    -- suggestions and complaints are kept as long as the reviews
    delete from public.feedback where created_at < now() - make_interval(months => months);
  end if;
  insert into public.review_cleanups (kept_months, deleted) values (months, gone);
  delete from public.review_cleanups where ran_at < now() - interval '1 year';
  return gone;
end;
$$;
-- only the scheduler (and the SQL Editor) runs it, never the website
revoke all on function public.delete_old_reviews() from public, anon, authenticated;

-- for Settings > Data (admins): is the nightly run set up, and what did it do last time?
create or replace function public.review_cleanup_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  scheduled boolean := false;
  last_run timestamptz;
  last_deleted int;
begin
  if public.app_role() <> 'admin' then
    raise exception 'Only admins can see the clean-up.' using errcode = '42501';
  end if;
  if to_regclass('cron.job') is not null then
    execute 'select exists (select 1 from cron.job where jobname = ''delete-old-reviews'' and active)' into scheduled;
  end if;
  select c.ran_at, c.deleted into last_run, last_deleted from public.review_cleanups c order by c.id desc limit 1;
  return jsonb_build_object('scheduled', scheduled, 'last_run', last_run, 'last_deleted', last_deleted);
end;
$$;
revoke all on function public.review_cleanup_status() from public, anon;
grant execute on function public.review_cleanup_status() to authenticated;

-- every night at 01:00 UTC (03:00 or 04:00 in Beirut)
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'Could not switch on pg_cron (%). Turn it on in Database > Extensions, then run this file again.', sqlerrm;
  end;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('delete-old-reviews', '0 1 * * *', 'select public.delete_old_reviews()');
  end if;
end;
$$;
