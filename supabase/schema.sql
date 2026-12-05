-- DATABASE SET-UP: run this whole file once in the SQL Editor of each company's own Supabase project,
-- then run roles.sql (admin / owner accounts; it replaces the "owner can …" rules below).
--
-- QUESTION COLUMNS: one "int check (… between 1 and 5)" column per question in src/config/questions.js,
-- named exactly like its key. Blend's are speed, staff and coffee: for another company, replace those three
-- lines below with its own keys before running this file. To add a question to a live project later:
--   alter table public.reviews add column <key> int check (<key> between 1 and 5);

create table public.reviews (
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

alter table public.reviews enable row level security;

create policy "customers can submit" on public.reviews
  for insert to anon, authenticated with check (contacted = false);

create policy "owner can read" on public.reviews
  for select to authenticated using (true);
create policy "owner can update" on public.reviews
  for update to authenticated using (true) with check (true);
create policy "owner can delete" on public.reviews
  for delete to authenticated using (true);

-- Table access for the app's two roles (newer Supabase projects don't grant it automatically, which
-- shows up as "permission denied for table reviews"). The policies above still decide which rows.
-- Customers (anon) may only add a rating; the signed-in owner may read, update and delete.
grant usage on schema public to anon, authenticated;
grant insert on public.reviews to anon, authenticated;
grant select, update, delete on public.reviews to authenticated;

-- Live calendar (optional): push new reviews to the dashboard the moment they arrive.
-- Without it the calendar still checks for new reviews every minute.
alter publication supabase_realtime add table public.reviews;

-- Speed: the dashboard always asks for "reviews between two dates, newest first".
-- This index answers that without reading the whole table (run once; safe to re-run).
create index if not exists reviews_created_at_idx on public.reviews (created_at desc);

-- ─── SPAM PROTECTION ────────────────────────────────────────────────────────────────────────────────
-- Each phone's browser keeps a random anonymous device id (src/customer/lib/device.js) and sends it
-- with every rating. The database then refuses:
--   * a 4th rating from the same device within 1 hour   (keep in step with RATINGS_PER_HOUR in src/config/settings.js)
--   * more than 40 ratings in any 10 minutes, shop-wide  (flood protection against bots)
-- Run STEP 1, publish the new app, then run STEP 2 (the old app doesn't send a device id).

-- STEP 1: the device column + an index so the counting stays fast. Safe for the old app.
alter table public.reviews add column if not exists device_id uuid;
create index if not exists reviews_device_recent_idx on public.reviews (device_id, created_at desc);

-- STEP 2: the limits, checked before every new rating.
create or replace function public.check_review_limits() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- the server sets the time, so nobody can back-date a rating to slip past the limits
  new.created_at := now();

  if new.device_id is null then
    raise exception 'missing_device';
  end if;

  -- one device at a time, so two ratings sent at the same moment can't both slip through
  perform pg_advisory_xact_lock(hashtext(new.device_id::text));

  if (select count(*) from public.reviews
      where device_id = new.device_id and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate_limit_device';
  end if;

  if (select count(*) from public.reviews where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'rate_limit_shop';
  end if;

  return new;
end;
$$;

drop trigger if exists reviews_limits on public.reviews;
create trigger reviews_limits before insert on public.reviews
  for each row execute function public.check_review_limits();
