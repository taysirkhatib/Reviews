-- RATELY 006: THE NUMBERS SUPER ADMIN SHOWS
-- Run after 005. One transaction: if any step fails, nothing changes. Safe to run again.
--
-- Everything here only reads, and each function checks who is asking first (private.need, 005). Reviews are counted the
-- way a shop's own dashboard counts them (supabase/dashboard.sql: change one, change the other):
--   average      every question answer added up / how many; reviews from before questions existed: their overall stars
--   stars        a review's own average, rounded (1 to 5)
--   low          any question at 2 stars or less; without answers: a phone number left
--   days         of the shop's own time zone
-- What guests wrote never leaves these functions; their phone numbers only for an admin with full control.

begin;

-- one index holds all that is counted, so a total never opens the reviews themselves
create index if not exists reviews_numbers_idx on public.reviews (shop_id, created_at)
  include (branch_id, overall, speed, staff, coffee, q4, q5);
drop index if exists public.reviews_shop_recent_idx;

-- payments stay in the income when their shop is erased: then without the shop, only its name
alter table public.shop_payments alter column shop_id drop not null;
alter table public.shop_payments add column if not exists shop_name text;
alter table public.shop_payments drop constraint if exists shop_payments_shop_id_fkey;
alter table public.shop_payments add constraint shop_payments_shop_id_fkey
  foreign key (shop_id) references public.shops (id) on delete set null;

-- what OpenAI asks, in dollars for 1 million tokens (openai.com, 25 December 2026). When a price changes or
-- OPENAI_MODEL is set to another one: insert or update its line here.
create table if not exists private.ai_prices (
  model text primary key,
  input numeric not null,
  cached numeric not null,
  output numeric not null
);
insert into private.ai_prices (model, input, cached, output) values
  ('gpt-6-luna', 0.10, 0.01, 0.50), ('gpt-6-sol', 2, 0.20, 10), ('gpt-6.1-sol', 2, 0.10, 10), ('gpt-6.2-sol', 2, 0.10, 10),
  ('gpt-6.1-terra', 1, 0.05, 5), ('gpt-6-astra', 10, 1, 50), ('gpt-6.2-astra', 8, 0.40, 40), ('gpt-6.3-astra', 8, 0.40, 40)
on conflict (model) do nothing;
alter table private.ai_prices enable row level security;


-- ════ EVERY SHOP ══════════════════════════════════════════════════════════════════════════════════════
-- when somebody was last here: their sign-in, or the last time their open page was renewed
create or replace function private.last_seen(account uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select greatest(u.last_sign_in_at, (select max(greatest(s.created_at, s.refreshed_at at time zone 'UTC')) from auth.sessions s where s.user_id = u.id))
  from auth.users u where u.id = account
$$;
-- an average like the dashboard's: null without reviews
create or replace function private.average(total numeric, answers numeric, overall numeric, n numeric) returns numeric
language sql immutable set search_path = '' as $$
  select round(case when answers > 0 then total / answers when n > 0 then overall / n end, 3)
$$;

-- The list everything starts from: one object a shop
--   id slug name type country zone status until price period owner phone speaks since deleted setup look kinds
--   n avg              all its reviews              n30 avg30   the last 30 days
--   n5 / nBefore       the last 5 days / the 28 days before the last 14: "no reviews for 6 days"
--   weeks              reviews in each of the last 12 full weeks (today isn't over yet), the oldest first
--   last               the day of its last review
--   branches           [{ id, name, code, open, main, n, avg, n30, week: [n, avg], before: [n, avg] (the 28 days before) }]
--   logins             [{ id, email, role, branch, seen }], owners first
--   ai { on, month (reports this month), failed }   alerts { on, trouble (since when Telegram refuses) }   page picks keep
drop function if exists public.superadmin_shops();
create function public.superadmin_shops() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  level text := private.need('billing', 'view');
begin
  return (
    with s as (
      select v.*, (now() at time zone v.time_zone)::date as today from public.shops v
    ),
    every as (
      select r.shop_id, r.branch_id, count(*) as n, min(r.created_at) as first, max(r.created_at) as last, sum(r.overall) as overall,
             sum(coalesce(r.speed, 0) + coalesce(r.staff, 0) + coalesce(r.coffee, 0) + coalesce(r.q4, 0) + coalesce(r.q5, 0)) as total,
             sum(num_nonnulls(r.speed, r.staff, r.coffee, r.q4, r.q5)) as answers
      from public.reviews r group by 1, 2
    ),
    lately as materialized ( -- by how many days ago
      select r.shop_id, r.branch_id, s.today - (r.created_at at time zone s.time_zone)::date as ago, count(*) as n, sum(r.overall) as overall,
             sum(coalesce(r.speed, 0) + coalesce(r.staff, 0) + coalesce(r.coffee, 0) + coalesce(r.q4, 0) + coalesce(r.q5, 0)) as total,
             sum(num_nonnulls(r.speed, r.staff, r.coffee, r.q4, r.q5)) as answers
      from s join public.reviews r on r.shop_id = s.id and r.created_at > now() - interval '87 days'
      group by 1, 2, 3
    ),
    by_branch as (
      select v.branch_id, sum(n) filter (where ago < 30) as n30,
             sum(n) filter (where ago < 7) as n7, sum(total) filter (where ago < 7) as total7, sum(answers) filter (where ago < 7) as answers7, sum(overall) filter (where ago < 7) as overall7,
             sum(n) filter (where ago between 7 and 34) as n28, sum(total) filter (where ago between 7 and 34) as total28,
             sum(answers) filter (where ago between 7 and 34) as answers28, sum(overall) filter (where ago between 7 and 34) as overall28
      from lately v where ago < 35 group by 1
    ),
    by_shop as (
      select v.shop_id, sum(n) filter (where ago < 30) as n30, sum(total) filter (where ago < 30) as total30, sum(answers) filter (where ago < 30) as answers30,
             sum(overall) filter (where ago < 30) as overall30, sum(n) filter (where ago < 5) as n5, sum(n) filter (where ago between 14 and 41) as before
      from lately v group by 1
    ),
    by_week as (
      select v.shop_id, (v.ago - 1) / 7 as week, sum(v.n) as n from lately v where v.ago between 1 and 84 group by 1, 2
    ),
    all_time as (
      select e.shop_id, sum(e.n) as n, min(e.first) as first, max(e.last) as last, sum(e.total) as total, sum(e.answers) as answers, sum(e.overall) as overall
      from every e group by 1
    ),
    b as (
      select b.shop_id, jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'code', b.code, 'open', b.active, 'main', b.is_default,
               'n', coalesce(e.n, 0), 'avg', private.average(e.total, e.answers, e.overall, e.n), 'n30', coalesce(l.n30, 0),
               'week', jsonb_build_array(coalesce(l.n7, 0), private.average(l.total7, l.answers7, l.overall7, l.n7)),
               'before', jsonb_build_array(coalesce(l.n28, 0), private.average(l.total28, l.answers28, l.overall28, l.n28)))
             order by b.is_default desc, b.created_at, b.name) as list
      from public.branches b
      left join every e on e.branch_id = b.id
      left join by_branch l on l.branch_id = b.id
      group by b.shop_id
    ),
    u as (
      select u.raw_app_meta_data ->> 'shop_id' as shop_id,
             jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'role', u.raw_app_meta_data ->> 'role',
               'branch', u.raw_app_meta_data ->> 'branch_id', 'title', u.raw_app_meta_data ->> 'title', 'pages', u.raw_app_meta_data -> 'pages',
               'seen', private.last_seen(u.id))
             order by u.raw_app_meta_data ->> 'role' desc, u.created_at) as list
      from auth.users u where u.raw_app_meta_data ->> 'role' in ('owner', 'branch', 'custom') group by 1
    ),
    settings as (
      select st.shop_id, jsonb_object_agg(st.key, st.value) as v
      from public.site_settings st where st.key in ('look', 'order_types', 'retention', 'ai_reports', 'reviews_page', 'customers') group by 1
    )
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', s.id, 'slug', s.slug, 'name', s.name, 'type', s.business_type, 'country', s.country_code, 'zone', s.time_zone, 'status', s.status,
        'until', s.paid_until, 'price', s.price, 'period', s.period, 'owner', s.owner_name, 'phone', case when level <> 'view' then s.owner_phone end,
        'speaks', s.speaks, 'notes', coalesce(s.notes, ''), 'since', least(s.created_at, t.first), 'deleted', s.deleted_at, 'setup', case when s.status = 'setup' then case when level = 'full' then s.setup else jsonb_build_object('step', s.setup -> 'step') end end,
        'look', st.v -> 'look', 'kinds', st.v -> 'order_types',
        'n', coalesce(t.n, 0), 'avg', private.average(t.total, t.answers, t.overall, t.n), 'last', (t.last at time zone s.time_zone)::date,
        'n30', coalesce(l.n30, 0), 'avg30', private.average(l.total30, l.answers30, l.overall30, l.n30), 'n5', coalesce(l.n5, 0), 'nBefore', coalesce(l.before, 0),
        'weeks', (select jsonb_agg(coalesce(w.n, 0) order by i.i desc) from generate_series(0, 11) i(i)
                  left join by_week w on w.shop_id = s.id and w.week = i.i),
        'branches', coalesce(b.list, '[]'), 'logins', coalesce(u.list, '[]'),
        'ai', jsonb_build_object('on', coalesce(st.v -> 'ai_reports' ->> 'enabled', 'true') <> 'false',
          'month', (select count(*) from public.ai_reports a where a.shop_id = s.id and a.report is not null and a.created_at >= date_trunc('month', now() at time zone s.time_zone) at time zone s.time_zone),
          'failed', (select count(*) from public.ai_reports a where a.shop_id = s.id and a.error is not null and a.created_at > now() - interval '14 days')),
        'alerts', jsonb_build_object('on', coalesce(tg.enabled, false) and exists (select private.alert_chats(s.id, null, true)),
          'trouble', (select min(x.at) from private.telegram_trouble x where x.shop_id = s.id)),
        'page', coalesce(st.v -> 'reviews_page' ->> 'enabled', 'true') <> 'false',
        'messages', coalesce(st.v -> 'customers' ->> 'send', 'true') <> 'false', -- (SEND MESSAGE on its Customers tab)
        'keep', coalesce((st.v -> 'retention' ->> 'months')::int, 12)) order by s.created_at), '[]')
    from s
    left join all_time t on t.shop_id = s.id
    left join by_shop l on l.shop_id = s.id
    left join b on b.shop_id = s.id
    left join u on u.shop_id = s.id::text
    left join settings st on st.shop_id = s.id
    left join private.telegram_shops tg on tg.shop_id = s.id
  );
end;
$$;

-- every payment, the newest first; name: only when its shop was erased
create or replace function public.superadmin_payments() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('billing', 'view');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'shop', p.shop_id, 'name', case when p.shop_id is null then coalesce(p.shop_name, 'An erased shop') end,
      'on', p.paid_on, 'method', p.method, 'amount', coalesce(p.amount, 0), 'until', p.until, 'note', coalesce(p.note, '')) order by p.paid_on desc, p.created_at desc), '[]')
    from public.shop_payments p);
end;
$$;

-- the reviews of every shop by month, the last 12: { "2026-12": n }
create or replace function public.superadmin_months() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('billing', 'view');
  return (select coalesce(jsonb_object_agg(t.month, t.n), '{}') from (
    select to_char(m.day, 'YYYY-MM') as month, sum(c.n) as n
    from public.shops s
    cross join lateral (select date_trunc('month', now() at time zone s.time_zone) - make_interval(months => i) as day from generate_series(0, 11) i) m
    cross join lateral (select count(*) as n from public.reviews r where r.shop_id = s.id
      and r.created_at >= m.day at time zone s.time_zone and r.created_at < (m.day + interval '1 month') at time zone s.time_zone) c
    where s.status <> 'deleted'
    group by 1 having sum(c.n) > 0) t);
end;
$$;


-- ════ ONE SHOP ════════════════════════════════════════════════════════════════════════════════════════
-- What its editing pages need, besides the list above:
--   now        when this was read: sent back with a save, so a change somebody else made meanwhile isn't overwritten
--   settings   its saved settings by key (not the comments the owner picked: only how many, picks)
--   changed    { part: { who, role, me, at } }: who saved each page last
--   cleared    { at, more }: when reviews were last cleared
--   customers  { n, back }: how many left a phone number, and how many of them came more than once
--   ai         { month, cost, each }: its reports this month, what they cost, and the average report
--   kept       how many reviews are kept now, and the day of the oldest
create or replace function private.ai_cost(model text, usage jsonb) returns numeric
language sql stable set search_path = '' as $$
  select ((coalesce((usage ->> 'input_tokens')::numeric, 0) - coalesce((usage -> 'input_tokens_details' ->> 'cached_tokens')::numeric, 0)) * p.input
          + coalesce((usage -> 'input_tokens_details' ->> 'cached_tokens')::numeric, 0) * p.cached
          + coalesce((usage ->> 'output_tokens')::numeric, 0) * p.output) / 1000000
  from private.ai_prices p where p.model = ai_cost.model
$$;
create or replace function private.ai_each() returns numeric
language sql stable security definer set search_path = '' as $$
  select avg(c.cost) from (select private.ai_cost(a.model, a.usage) as cost from public.ai_reports a where a.usage is not null order by a.created_at desc limit 50) c
$$;
-- a customer is one phone number, however it was typed (the same digits as dashboard_customers in dashboard.sql)
create or replace function private.guest_key(phone text, country text) returns text
language sql immutable set search_path = '' as $$
  select case when left(x.v, 1) = '+' then substr(x.v, 2) when left(x.v, 2) = '00' then substr(x.v, 3) else country || ltrim(x.v, '0') end
  from (select regexp_replace(phone, '[^0-9+]', '', 'g') as v) x
$$;

create or replace function public.superadmin_shop(shop uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  level text := private.need('billing', 'view');
  s public.shops;
begin
  select * into s from public.shops where id = shop;
  if s.id is null then
    raise exception 'This shop no longer exists.';
  end if;
  return jsonb_build_object('now', clock_timestamp(),
    'details', jsonb_build_object('name', s.name, 'type', s.business_type, 'country', s.country_code, 'zone', s.time_zone, 'owner', coalesce(s.owner_name, ''),
      'phone', case when level <> 'view' then coalesce(s.owner_phone, '') end, 'notes', coalesce(s.notes, '')),
    'price', s.price, 'period', s.period,
    'settings', (select coalesce(jsonb_object_agg(st.key, case when st.key = 'reviews_page' then st.value - 'featured' else st.value end), '{}') from public.site_settings st where st.shop_id = shop),
    'picks', (select case when jsonb_typeof(st.value -> 'featured') = 'array' then jsonb_array_length(st.value -> 'featured') else 0 end from public.site_settings st where st.shop_id = shop and st.key = 'reviews_page'),
    'changed', (select coalesce(jsonb_object_agg(c.part, jsonb_build_object('who', c.who_name, 'role', c.who_role, 'me', c.who = auth.uid(), 'at', c.at)), '{}')
      from (select distinct on (a.part) a.* from private.activity a where a.shop_id = shop and a.part is not null order by a.part, a.id desc) c),
    'cleared', (select jsonb_build_object('at', a.at, 'more', a.more) from private.activity a where a.shop_id = shop and a.what = 'Cleared reviews' order by a.id desc limit 1),
    'customers', (select jsonb_build_object('n', count(*), 'back', count(*) filter (where g.n > 1)) from (
      select count(*) as n from public.reviews r where r.shop_id = shop and r.contact_phone <> '' and r.contact_phone ~ '\S' group by private.guest_key(r.contact_phone, s.country_code)) g),
    'ai', (select jsonb_build_object('month', count(*) filter (where a.report is not null), 'cost', coalesce(sum(private.ai_cost(a.model, a.usage)), 0), 'each', private.ai_each())
      from public.ai_reports a where a.shop_id = shop and a.created_at >= date_trunc('month', now() at time zone s.time_zone) at time zone s.time_zone),
    'kept', (select jsonb_build_object('n', count(*), 'first', (min(r.created_at) at time zone s.time_zone)::date) from public.reviews r where r.shop_id = shop));
end;
$$;

-- Its reviews by branch and day: the page works out every time and every branch from these, at once.
-- → { today, rows: [[branch, day, reviews, sum of the answers, answers, sum of the overall stars, 1★, 2★, 3★, 4★, 5★, low]] }
create or replace function public.superadmin_days(shop uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.shops;
begin
  perform private.need('billing', 'view');
  select * into s from public.shops where id = shop;
  return jsonb_build_object('today', (now() at time zone s.time_zone)::date, 'rows', (
    with r as (
      select v.branch_id, (v.created_at at time zone s.time_zone)::date as day, v.overall, x.total, x.answers,
             case when x.answers > 0 then least(v.speed, v.staff, v.coffee, v.q4, v.q5) <= 2 else coalesce(v.contact_phone, '') <> '' end as low,
             least(5, greatest(1, case when x.answers > 0 then floor(x.total::numeric / x.answers + 0.5) else v.overall end)) as stars
      from public.reviews v
      cross join lateral (select coalesce(v.speed, 0) + coalesce(v.staff, 0) + coalesce(v.coffee, 0) + coalesce(v.q4, 0) + coalesce(v.q5, 0) as total,
                                 num_nonnulls(v.speed, v.staff, v.coffee, v.q4, v.q5) as answers) x
      where v.shop_id = shop
    )
    select coalesce(jsonb_agg(jsonb_build_array(d.branch_id, d.day, d.n, d.total, d.answers, d.overall, d.s1, d.s2, d.s3, d.s4, d.s5, d.low) order by d.day), '[]')
    from (select branch_id, day, count(*) as n, sum(total) as total, sum(answers) as answers, sum(overall) as overall,
                 count(*) filter (where stars = 1) as s1, count(*) filter (where stars = 2) as s2, count(*) filter (where stars = 3) as s3,
                 count(*) filter (where stars = 4) as s4, count(*) filter (where stars = 5) as s5, count(*) filter (where low) as low
          from r group by 1, 2) d));
end;
$$;

-- One time of a shop (from_day to to_day, both included), and the same number of days before it:
--   questions { key: [sum, answers, sum before, answers before] }   reasons [{ key, text, n }] ("What was wrong?")
--   lows, called (low reviews, and how many the shop called back)   types { inhouse, takeaway, none }
create or replace function public.superadmin_summary(shop uuid, from_day date, to_day date, branch uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.shops;
  start_at timestamptz;
  end_at timestamptz;
  before_at timestamptz;
begin
  perform private.need('billing', 'view');
  select * into s from public.shops where id = shop;
  start_at := from_day::timestamp at time zone s.time_zone;
  end_at := (to_day + 1)::timestamp at time zone s.time_zone;
  before_at := (from_day - (to_day - from_day + 1))::timestamp at time zone s.time_zone;
  return (
    with r as (
      select v.speed, v.staff, v.coffee, v.q4, v.q5, v.reasons, v.contacted, v.order_type, v.created_at >= start_at as now_is,
             case when num_nonnulls(v.speed, v.staff, v.coffee, v.q4, v.q5) > 0 then least(v.speed, v.staff, v.coffee, v.q4, v.q5) <= 2 else coalesce(v.contact_phone, '') <> '' end as low
      from public.reviews v
      where v.shop_id = shop and v.created_at >= before_at and v.created_at < end_at and (branch is null or v.branch_id = branch)
    ),
    q as (
      select k.key, sum(k.stars) filter (where r.now_is) as a, count(k.stars) filter (where r.now_is) as b,
             sum(k.stars) filter (where not r.now_is) as c, count(k.stars) filter (where not r.now_is) as d
      from r cross join lateral (values ('speed', r.speed), ('staff', r.staff), ('coffee', r.coffee), ('q4', r.q4), ('q5', r.q5)) k(key, stars)
      group by 1
    ),
    w as (
      select e.key, e.value as text, count(*) as n
      from r cross join lateral jsonb_each_text(case when jsonb_typeof(r.reasons) = 'object' then r.reasons else '{}' end) e
      where r.now_is and btrim(e.value) <> '' group by 1, 2 order by 3 desc, 2 limit 30
    )
    select jsonb_build_object(
      'questions', (select coalesce(jsonb_object_agg(q.key, jsonb_build_array(coalesce(q.a, 0), q.b, coalesce(q.c, 0), q.d)), '{}') from q),
      'reasons', (select coalesce(jsonb_agg(to_jsonb(w) order by w.n desc, w.text), '[]') from w),
      'lows', count(*) filter (where now_is and low), 'called', count(*) filter (where now_is and low and contacted),
      'types', jsonb_build_object('inhouse', count(*) filter (where now_is and order_type = 'inhouse'), 'takeaway', count(*) filter (where now_is and order_type = 'takeaway'),
                                  'pickup', count(*) filter (where now_is and order_type = 'pickup'), 'delivery', count(*) filter (where now_is and order_type = 'delivery'),
                                  'none', count(*) filter (where now_is and order_type is null)))
    from r);
end;
$$;

-- how many reviews a clear would delete (the same days as superadmin_clear_reviews)
create or replace function public.superadmin_count_reviews(shop uuid, from_day date default null, to_day date default null, branch uuid default null) returns int
language plpgsql stable security definer set search_path = '' as $$
declare
  zone text := (select s.time_zone from public.shops s where s.id = shop);
begin
  perform private.need('view');
  return (select count(*) from public.reviews r
    where r.shop_id = shop and (branch is null or r.branch_id = branch)
      and (from_day is null or r.created_at >= from_day::timestamp at time zone zone)
      and (to_day is null or r.created_at < (to_day + 1)::timestamp at time zone zone));
end;
$$;


-- ════ CUSTOMERS OF EVERY SHOP ═════════════════════════════════════════════════════════════════════════
-- Everybody who left a phone number, in the first segment that fits: unhappy (the last review was low), lost (no visit
-- for 90 days), loyal (5 visits or more), returning (2 to 4), new.
--   filters  { segment, shop, branch, stars: high (4 or more) | mid (3 to 4) | low (under 3), seen: week | month |
--              quarter | old (over 90 days), q: a name or 3 digits and more of a number }
--   sort     name | visits | average | last, or with "-" in front the other way round
-- → { counts: { all, unhappy, … } (every filter but the segment), n, rows: [{ id, shop, branch, name, phone, visits,
--     average, last, segment }] }. id: their last review, which superadmin_customer() opens.
create or replace function public.superadmin_customers(filters jsonb default '{}', sort text default '-last', skip int default 0, take int default 25) returns jsonb
language plpgsql stable security definer set search_path = '' set work_mem = '64MB' as $$
declare
  level text := private.need('view');
  f_shop uuid := nullif(filters ->> 'shop', '')::uuid;
  f_branch uuid := nullif(filters ->> 'branch', '')::uuid;
  f_segment text := nullif(filters ->> 'segment', '');
  f_stars text := coalesce(filters ->> 'stars', '');
  f_seen text := coalesce(filters ->> 'seen', '');
  words text := lower(btrim(coalesce(filters ->> 'q', '')));
  digits text := case when level = 'full' then regexp_replace(coalesce(filters ->> 'q', ''), '\D', '', 'g') else '' end;
  down boolean := left(sort, 1) = '-';
  by_what text := ltrim(sort, '-');
begin
  return (
    with v as (
      select r.id, r.shop_id, r.branch_id, r.created_at, r.contact_name, r.contact_phone, r.overall, x.total, x.answers,
             case when x.answers > 0 then least(r.speed, r.staff, r.coffee, r.q4, r.q5) <= 2 else true end as low,
             -- the same as private.guest_key: written out here, because calling it for every review of every shop takes long
             case when left(x.v, 1) = '+' then substr(x.v, 2) when left(x.v, 2) = '00' then substr(x.v, 3) else s.country_code || ltrim(x.v, '0') end as key
      from public.shops s
      join public.reviews r on r.shop_id = s.id and r.contact_phone is not null and r.contact_phone <> '' and r.contact_phone ~ '\S'
      cross join lateral (select coalesce(r.speed, 0) + coalesce(r.staff, 0) + coalesce(r.coffee, 0) + coalesce(r.q4, 0) + coalesce(r.q5, 0) as total,
                                 num_nonnulls(r.speed, r.staff, r.coffee, r.q4, r.q5) as answers,
                                 case when r.contact_phone ~ '^[0-9+]*$' then r.contact_phone else regexp_replace(r.contact_phone, '[^0-9+]', '', 'g') end as v) x
      where s.status <> 'deleted' and (f_shop is null or s.id = f_shop)
    ),
    c as ( -- the id, branch, number and stars of their last review, and the last name they gave
      select v.shop_id, count(*) as visits, max(v.created_at) as last,
             case when sum(v.answers) > 0 then sum(v.total)::numeric / sum(v.answers) else avg(v.overall) end as average,
             (array_agg(v.id order by v.created_at desc, v.id))[1] as id,
             (array_agg(v.branch_id order by v.created_at desc, v.id))[1] as branch_id,
             (array_agg(v.contact_phone order by v.created_at desc, v.id))[1] as phone,
             (array_agg(v.low order by v.created_at desc, v.id))[1] as low,
             coalesce((array_agg(btrim(v.contact_name) order by v.created_at desc, v.id) filter (where btrim(v.contact_name) <> ''))[1], '') as name
      from v group by v.shop_id, v.key
    ),
    t as (
      select c.*, case when c.low then 'unhappy' when c.last < now() - interval '90 days' then 'lost' when c.visits >= 5 then 'loyal' when c.visits > 1 then 'returning' else 'new' end as segment
      from c
    ),
    found as materialized (
      select t.* from t
      where (f_branch is null or t.branch_id = f_branch)
        and case f_stars when 'high' then t.average >= 4 when 'mid' then t.average >= 3 and t.average < 4 when 'low' then t.average < 3 else true end
        and case f_seen when 'week' then t.last > now() - interval '7 days' when 'month' then t.last > now() - interval '30 days'
                        when 'quarter' then t.last > now() - interval '90 days' when 'old' then t.last <= now() - interval '90 days' else true end
        and (words = '' or strpos(lower(t.name), words) > 0 or (length(digits) > 2 and strpos(regexp_replace(t.phone, '\D', '', 'g'), digits) > 0))
    ),
    page as (
      select p.*, row_number() over () as pos from (
        select f.* from found f where f_segment is null or f.segment = f_segment
        order by case when by_what = 'name' and not down then lower(f.name) end, case when by_what = 'name' and down then lower(f.name) end desc,
                 case by_what when 'visits' then f.visits when 'average' then f.average when 'last' then extract(epoch from f.last) end * case when down then -1 else 1 end, f.last desc, f.id
        offset greatest(skip, 0) limit least(greatest(take, 0), 1000)) p
    )
    select jsonb_build_object(
      'counts', (select jsonb_build_object('all', count(*), 'new', count(*) filter (where segment = 'new'), 'returning', count(*) filter (where segment = 'returning'),
                   'loyal', count(*) filter (where segment = 'loyal'), 'unhappy', count(*) filter (where segment = 'unhappy'), 'lost', count(*) filter (where segment = 'lost')) from found),
      'n', (select count(*) from found where f_segment is null or segment = f_segment),
      'rows', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'shop', p.shop_id, 'branch', p.branch_id, 'name', p.name,
                 'phone', case when level = 'full' then btrim(p.phone) end, 'visits', p.visits, 'average', round(p.average, 3), 'last', p.last, 'segment', p.segment) order by p.pos), '[]') from page p)));
end;
$$;

-- one customer (id: any review of theirs): { phone, country, visits: [{ at, branch, type, average }] }, the newest first
create or replace function public.superadmin_customer(id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  level text := private.need('view');
  r public.reviews;
  country text;
begin
  select * into r from public.reviews v where v.id = superadmin_customer.id;
  if r.id is null then
    raise exception 'This customer''s reviews were deleted.';
  end if;
  country := (select s.country_code from public.shops s where s.id = r.shop_id);
  return jsonb_build_object('phone', case when level = 'full' then btrim(r.contact_phone) end, 'visits', (
    select jsonb_agg(jsonb_build_object('at', v.created_at, 'branch', v.branch_id, 'type', v.order_type,
      'average', round(coalesce((select avg(a) from unnest(array[v.speed, v.staff, v.coffee, v.q4, v.q5]) a), v.overall), 2)) order by v.created_at desc)
    from public.reviews v where v.shop_id = r.shop_id and v.contact_phone <> '' and private.guest_key(v.contact_phone, country) = private.guest_key(r.contact_phone, country)));
end;
$$;


-- ════ AI REPORTS ══════════════════════════════════════════════════════════════════════════════════════
-- { each: what a report costs on average, months: { "2026-12": [reports, dollars] }, shops: { id: [reports, dollars] }
--   this month, last: { at, n } the last time the schedule wrote some }
create or replace function public.superadmin_ai() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('view');
  return (
    with a as (
      select r.shop_id, to_char(r.created_at at time zone s.time_zone, 'YYYY-MM') as month, to_char(now() at time zone s.time_zone, 'YYYY-MM') as this_month,
             r.report is not null as written, coalesce(private.ai_cost(r.model, r.usage), 0) as cost
      from public.ai_reports r join public.shops s on s.id = r.shop_id
      where r.created_at > date_trunc('month', now()) - interval '5 months 2 days'
    )
    select jsonb_build_object('each', private.ai_each(),
      'months', (select coalesce(jsonb_object_agg(m.month, jsonb_build_array(m.n, m.cost)), '{}') from (select month, count(*) filter (where written) as n, sum(cost) as cost from a group by 1) m),
      'shops', (select coalesce(jsonb_object_agg(m.shop_id, jsonb_build_array(m.n, m.cost)), '{}') from (select shop_id, count(*) filter (where written) as n, sum(cost) as cost from a where month = this_month group by 1) m)));
end;
$$;

-- a shop's reports, the newest first: [{ id, kind, branch (null = the whole shop), from, to, label, at, error }]
create or replace function public.superadmin_ai_reports(shop uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('view');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'branch', r.branch_id, 'from', r.period_start, 'to', r.period_end, 'label', r.period_label,
      'at', r.created_at, 'error', r.error) order by r.period_end desc, r.kind desc, r.created_at desc), '[]')
    from (select * from public.ai_reports a where a.shop_id = shop order by a.period_end desc, a.created_at desc limit 400) r);
end;
$$;
-- one of them, without what guests wrote (the comments behind it, and the ones it quotes)
create or replace function public.superadmin_ai_report(id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.ai_reports;
begin
  perform private.need('view');
  select * into r from public.ai_reports a where a.id = superadmin_ai_report.id;
  if r.id is null then
    raise exception 'This report no longer exists.';
  end if;
  return jsonb_build_object('id', r.id, 'kind', r.kind, 'branch', r.branch_id, 'label', r.period_label, 'at', r.created_at, 'error', r.error,
    'stats', r.stats - 'comments', 'cost', private.ai_cost(r.model, r.usage),
    'report', case when jsonb_typeof(r.report -> 'insights') = 'array'
      then jsonb_set(r.report, '{insights}', (select coalesce(jsonb_agg(i.v - 'quotes' order by i.pos), '[]') from jsonb_array_elements(r.report -> 'insights') with ordinality i(v, pos)))
      else r.report end);
end;
$$;



-- ════ THE ACTIVITY LOG ════════════════════════════════════════════════════════════════════════════════
--   filters  { who: an admin's id | owners | system, shop, type (or "-signin": all but that one), days: 7 | 30 | 90, q }
create or replace function private.found_log(filters jsonb, zone text) returns setof private.activity
language sql stable security definer set search_path = '' as $$
  select a.* from private.activity a
  where (coalesce(filters ->> 'who', '') = '' or case filters ->> 'who' when 'owners' then a.who_role in ('owner', 'branch', 'custom') when 'system' then a.who_role = 'system' else a.who::text = filters ->> 'who' end)
    and (coalesce(filters ->> 'shop', '') = '' or a.shop_id::text = filters ->> 'shop')
    and (coalesce(filters ->> 'type', '') = '' or a.type = filters ->> 'type' or (filters ->> 'type' like '-%' and '-' || a.type <> filters ->> 'type'))
    and (coalesce(filters ->> 'days', '') = '' or a.at >= ((now() at time zone zone)::date + 1 - (filters ->> 'days')::int)::timestamp at time zone zone)
    and (btrim(coalesce(filters ->> 'q', '')) = '' or strpos(lower(concat_ws(' ', a.what, a.more, a.who_name, a.shop_name, a.device, a.ip)), lower(btrim(filters ->> 'q'))) > 0)
$$;
create or replace function private.log_line(a private.activity) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', a.id, 'at', a.at, 'who', a.who, 'name', a.who_name, 'role', a.who_role, 'type', a.type, 'shop', a.shop_id, 'shop_name', a.shop_name,
                            'what', a.what, 'more', a.more, 'from', concat_ws(', ', nullif(a.device, ''), nullif(a.ip, '')))
$$;
-- the days that have lines, the newest first: { total, days: [{ day, n }] }, in the time zone of whoever looks (zone)
create or replace function public.superadmin_log_days(filters jsonb default '{}', zone text default 'UTC', skip int default 0, take int default 14) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('view');
  return (with d as (select (a.at at time zone zone)::date as day, count(*) as n from private.found_log(filters, zone) a group by 1)
    select jsonb_build_object('total', (select count(*) from d), 'days', coalesce((select jsonb_agg(to_jsonb(p) order by p.day desc) from (select * from d order by day desc offset skip limit take) p), '[]')));
end;
$$;
-- the lines from one day to another (both included), the newest first; without days: the latest ones
create or replace function public.superadmin_log(filters jsonb default '{}', zone text default 'UTC', from_day date default null, to_day date default null, take int default 500) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('view');
  return (select coalesce(jsonb_agg(private.log_line(l) order by l.at desc, l.id desc), '[]') from (
    select a.* from private.found_log(filters, zone) a
    where (from_day is null or a.at >= from_day::timestamp at time zone zone) and (to_day is null or a.at < (to_day + 1)::timestamp at time zone zone)
    order by a.at desc, a.id desc limit least(greatest(take, 0), 5000)) l);
end;
$$;


-- ════ WHO MAY CALL WHAT ═══════════════════════════════════════════════════════════════════════════════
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

commit;
