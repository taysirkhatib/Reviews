-- RATELY 002: AI REPORTS FOR EVERY SHOP
-- Replaces supabase/ai-reports.sql (one shop). Run after 001. Safe to run again; reports already made stay (they
-- become shop #1's). The AI never calculates anything: ai_report_stats() counts and averages, the AI only writes.
--
-- TRY IT (SQL Editor):
--   select public.ai_report_stats('weekly',  (select id from public.shops where slug = 'blend'));
--   select public.ai_report_stats('monthly', (select id from public.shops where slug = 'blend'),
--                                 (select b.id from public.branches b join public.shops s on s.id = b.shop_id
--                                  where s.slug = 'blend' and b.code = 'downtown'));
--
--   report_kind   'weekly'  = the last full Monday–Sunday week, compared with the week before
--                 'monthly' = the last full calendar month, compared with the month before
--   report_shop   the shop; weeks, months, hours and day parts are counted in its time zone (shops.time_zone)
--   report_branch one of its branches, or null for the whole shop (adds a comparison of the branches)
--   ref           "now" (to make a report as if it were another day)
--   low_max       a rating at or under this is "low" (LOW_RATING_MAX in src/config/settings.js)
--
-- What it returns (one JSON object):
--   period, previous_period   start/end (local) and a label like "Dec 7 – Dec 13, 2026"
--   questions                 [{key, label}]: the shop's question columns, with their wording
--   groups                    averages by group, each {current, previous, changes}: all (the totals), daypart,
--                             order_type, order_type_and_daypart (in the shop's own words; left out for a shop with one
--                             QR code a branch), weekday, branch (company report only);
--                             every cell {reviews, overall_avg, low_ratings, questions}. "changes" lists only
--                             the averages that really moved ("clear" or "possible", see clear_changes below)
--   stars                     how many 1★…5★ overall ratings this period
--   low_rating_reasons        "What was wrong?" picks this period, with counts
--   follow_up                 low ratings this period, how many left a phone, how many still not contacted
--   comments                  this period's comments, numbered R1… (the AI quotes them by number); customers
--                             write their suggestions and complaints here too. No names, no phone numbers
--   branch_follow_up          (company report only) low ratings still waiting for a call, per branch
--
-- Only the database and the server can run it (it reads every shop): not the website's logins.

begin;

drop function if exists public.ai_report_stats(text, uuid, timestamptz, text, int);
create or replace function public.ai_report_stats(
  report_kind text,
  report_shop uuid,
  report_branch uuid default null,
  ref timestamptz default now(),
  low_max int default 2
) returns jsonb
-- security definer: it reads the reviews itself (the server's own login can't read the tables directly);
-- only the server may call it (see the grant below the function)
language plpgsql security definer set search_path = public as $$
declare
  tz text;
  local_now timestamp;
  cur_start_l timestamp;
  cur_end_l timestamp;
  prev_start_l timestamp;
  cur_start timestamptz;
  cur_end timestamptz;
  prev_start timestamptz;
  qkeys text[];
  kinds text[]; -- what the shop calls in-house and takeaway, and what guests of the takeaway code can pick (PICKS in
                -- src/core/orderTypes.js); null when it doesn't tell them apart
  result jsonb;
begin
  select s.time_zone into tz from public.shops s where s.id = report_shop;
  if tz is null then
    raise exception 'No shop with the id %.', report_shop;
  end if;
  if report_branch is not null
     and not exists (select 1 from public.branches b where b.id = report_branch and b.shop_id = report_shop) then
    raise exception 'That branch isn''t in this shop.';
  end if;
  local_now := ref at time zone tz;
  if report_kind = 'weekly' then
    cur_end_l := date_trunc('week', local_now);
    cur_start_l := cur_end_l - interval '7 days';
    prev_start_l := cur_start_l - interval '7 days';
  elsif report_kind = 'monthly' then
    cur_end_l := date_trunc('month', local_now);
    cur_start_l := cur_end_l - interval '1 month';
    prev_start_l := cur_start_l - interval '1 month';
  else
    raise exception 'report_kind must be weekly or monthly, not %', report_kind;
  end if;
  cur_start := cur_start_l at time zone tz;
  cur_end := cur_end_l at time zone tz;
  prev_start := prev_start_l at time zone tz;

  select array[coalesce(nullif(st.value ->> 'inhouse', ''), 'In-house'), coalesce(nullif(st.value ->> 'takeaway', ''), 'Takeaway / delivery'),
               'Takeaway', 'Delivery']
  into kinds
  from (values (report_shop)) this (shop)
  left join public.site_settings st on st.shop_id = this.shop and st.key = 'order_types'
  where coalesce(st.value ->> 'two', 'true') <> 'false';

  -- the questions: every whole-number column of reviews except overall; the spare columns q4 / q5 only while a
  -- question this shop added in Settings > Questions uses them
  select array_agg(c.column_name::text order by c.ordinal_position) into qkeys
  from information_schema.columns c
  where c.table_schema = 'public' and c.table_name = 'reviews' and c.data_type = 'integer'
    and c.column_name <> 'overall'
    and (c.column_name::text not in ('q4', 'q5') or exists (
      select 1 from public.site_settings s,
             jsonb_array_elements(case when jsonb_typeof(s.value) = 'array' then s.value else '[]'::jsonb end) e
      where s.shop_id = report_shop and s.key = 'questions' and e ->> 'key' = c.column_name::text));

  -- this period's and the previous period's reviews, one row each, with everything the report groups by
  drop table if exists pg_temp.ai_r;
  create temp table ai_r as
  select v.id, v.branch_id, v.created_at, v.overall, v.comment, v.reasons, v.order_details, v.contacted,
         v.contact_phone is not null as left_contact,
         case v.order_type when 'takeaway' then 2 when 'pickup' then 3 when 'delivery' then 4 else 1 end as kind,   -- in "kinds"; no type = an older QR code = in-house
         v.created_at at time zone tz as local_at,
         case when v.created_at >= cur_start then 'current' else 'previous' end as period,
         (select jsonb_object_agg(k, to_jsonb(v) -> k) from unnest(qkeys) k) as q,
         v.overall <= low_max
           or exists (select 1 from unnest(qkeys) k where (to_jsonb(v) ->> k)::int <= low_max) as low
  from public.reviews v
  where v.shop_id = report_shop and v.created_at >= prev_start and v.created_at < cur_end
    and (report_branch is null or v.branch_id = report_branch);

  alter table ai_r add column daypart text, add column daypart_ord int;
  update ai_r set
    daypart = case when extract(hour from local_at) between 6 and 9 then 'Morning 6-10'
                   when extract(hour from local_at) between 10 and 12 then 'Late morning 10-13'
                   when extract(hour from local_at) between 13 and 16 then 'Afternoon 13-17'
                   when extract(hour from local_at) >= 17 then 'Evening 17-24'
                   else 'Night 0-6' end,
    daypart_ord = case when extract(hour from local_at) between 6 and 9 then 1
                       when extract(hour from local_at) between 10 and 12 then 2
                       when extract(hour from local_at) between 13 and 16 then 3
                       when extract(hour from local_at) >= 17 then 4 else 5 end
  where true;  -- every row: Supabase refuses an update without a where clause when the server calls this

  with
  -- the same review counted once per grouping: all, its day part, its order type, its weekday
  tagged as (
    select r.*, d.dim, d.grp, d.ord
    from ai_r r
    cross join lateral (values
      ('all', 'All', 0),
      ('daypart', r.daypart, r.daypart_ord),
      -- (no names: null rows, dropped below)
      ('order_type', kinds[r.kind], r.kind),
      ('order_type_and_daypart', kinds[r.kind] || ', ' || r.daypart, r.kind * 10 + r.daypart_ord),
      ('weekday', to_char(r.local_at, 'FMDay'), extract(isodow from r.local_at)::int),
      -- company report only: each branch (null rows are dropped below)
      ('branch', case when report_branch is null then
         (select b.name from public.branches b where b.id = r.branch_id) end, 0)
    ) d(dim, grp, ord)
    where d.grp is not null
  ),
  -- every measure (overall + each question) of every review, per group: count, average and spread
  measures as (
    select t.dim, t.grp, t.period, m.measure, m.val
    from tagged t
    cross join lateral (
      select 'overall' as measure, t.overall::numeric as val
      union all
      select k, (t.q ->> k)::numeric from unnest(qkeys) k
    ) m
    where m.val is not null
  ),
  mstats as (
    select dim, grp, period, measure, count(*) as n, avg(val) as a, coalesce(var_samp(val), 0) as v
    from measures
    group by dim, grp, period, measure
  ),
  -- Which averages really changed. Both periods need 8+ ratings and a move of 0.3+ stars; then the move is
  -- compared with what chance alone does (standard errors, "z"). A report checks ~100 group × question pairs,
  -- so at the usual 2 a few of them "change" by pure chance every time:
  --   clear     z >= 3      the AI may build an insight on it
  --   possible  z 2.5 – 3   only if comments back it up on their own, never with high confidence
  -- Everything else counts as steady, however it looks.
  tested as (
    select c.dim, c.grp, c.measure, p.a as before, c.a as now, c.n as n_now, p.n as n_before,
           abs(c.a - p.a) / nullif(sqrt(c.v / c.n + p.v / p.n), 0) as z
    from mstats c
    join mstats p on p.dim = c.dim and p.grp = c.grp and p.measure = c.measure and p.period = 'previous'
    where c.period = 'current' and c.n >= 8 and p.n >= 8 and abs(c.a - p.a) >= 0.3
  ),
  clear_changes as (
    select t.dim, t.grp,
           jsonb_agg(jsonb_build_object(
             'measure', t.measure, 'from', round(t.before, 2), 'to', round(t.now, 2),
             'strength', case when coalesce(t.z, 99) >= 3 then 'clear' else 'possible' end,
             'reviews_now', t.n_now, 'reviews_before', t.n_before) order by t.measure) as list
    from tested t
    where coalesce(t.z, 99) >= 2.5
    group by t.dim, t.grp
  ),
  cells as (
    select t.dim, t.grp, min(t.ord) as ord, t.period,
           jsonb_build_object(
             'reviews', count(*),
             'overall_avg', round(avg(t.overall), 2),
             'low_ratings', count(*) filter (where t.low),
             'questions', (select jsonb_object_agg(s.measure, round(s.a, 2)) from mstats s
                           where s.dim = t.dim and s.grp = t.grp and s.period = t.period
                             and s.measure <> 'overall')
           ) as cell
    from tagged t
    group by t.dim, t.grp, t.period
  ),
  grouped as (
    select c.dim, c.grp, min(c.ord) as ord,
           (array_agg(c.cell) filter (where c.period = 'current'))[1] as cur,
           (array_agg(c.cell) filter (where c.period = 'previous'))[1] as prev
    from cells c
    group by c.dim, c.grp
  ),
  groups_json as (
    select jsonb_object_agg(dim, list) as j from (
      select g.dim, jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
               'group', g.grp, 'current', g.cur, 'previous', g.prev,
               'changes', (select cc.list from clear_changes cc where cc.dim = g.dim and cc.grp = g.grp)))
             order by g.ord, g.grp) as list
      from grouped g group by g.dim
    ) x
  ),
  -- this period's comments: low ratings first (they matter most), then the newest; at most 200
  picked as (
    select r.*, row_number() over (order by r.low desc, r.created_at desc) as n
    from ai_r r
    where r.period = 'current' and nullif(btrim(r.comment), '') is not null
    order by r.low desc, r.created_at desc
    limit 200
  )
  select jsonb_build_object(
    'kind', report_kind,
    'scope', case when report_branch is null then 'company' else 'branch' end,
    'branch', (select jsonb_build_object('id', b.id, 'name', b.name) from public.branches b where b.id = report_branch),
    'time_zone', tz,
    'period', jsonb_build_object('start', cur_start_l, 'end', cur_end_l - interval '1 second',
      'label', to_char(cur_start_l, 'FMMon FMDD') || ' – ' || to_char(cur_end_l - interval '1 day', 'FMMon FMDD, YYYY')),
    'previous_period', jsonb_build_object('start', prev_start_l, 'end', cur_start_l - interval '1 second',
      'label', to_char(prev_start_l, 'FMMon FMDD') || ' – ' || to_char(cur_start_l - interval '1 day', 'FMMon FMDD, YYYY')),
    'low_rating_means', 'any question or the overall rated ' || low_max || ' stars or less',
    'questions', (  -- in the order and wording of Settings > Questions
      select jsonb_agg(jsonb_build_object('key', u.k, 'label', coalesce(e.item ->> 'label', initcap(u.k)))
                       order by e.pos nulls last, u.o)
      from unnest(qkeys) with ordinality u(k, o)
      left join lateral (
        select x.item, x.pos
        from public.site_settings s,
             jsonb_array_elements(case when jsonb_typeof(s.value) = 'array' then s.value else '[]'::jsonb end)
               with ordinality x(item, pos)
        where s.shop_id = report_shop and s.key = 'questions' and x.item ->> 'key' = u.k
        limit 1
      ) e on true),
    'groups', (select j from groups_json),
    'stars', (select jsonb_build_array(
        count(*) filter (where overall = 1), count(*) filter (where overall = 2), count(*) filter (where overall = 3),
        count(*) filter (where overall = 4), count(*) filter (where overall = 5))
      from ai_r where period = 'current'),
    'low_rating_reasons', coalesce((
      select jsonb_agg(jsonb_build_object('question', x.question, 'reason', x.reason, 'count', x.n, 'before', x.b) order by x.n desc)
      from (select e.key as question, e.value as reason,
                   count(*) filter (where r.period = 'current') as n, count(*) filter (where r.period = 'previous') as b
            from ai_r r cross join lateral jsonb_each_text(case when jsonb_typeof(r.reasons) = 'object' then r.reasons else '{}'::jsonb end) e
            group by e.key, e.value) x
      where x.n > 0), '[]'::jsonb),
    'follow_up', (select jsonb_build_object(
        'low_ratings', count(*) filter (where low),
        'left_a_phone', count(*) filter (where low and left_contact),
        'not_contacted_yet', count(*) filter (where low and left_contact and not contacted))
      from ai_r where period = 'current'),
    'comments_total', (select count(*) from ai_r where period = 'current' and nullif(btrim(comment), '') is not null),
    'comments', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'ref', 'R' || p.n,
        'id', p.id,
        'branch', case when report_branch is null then (select b.name from public.branches b where b.id = p.branch_id) end,
        'when', to_char(p.local_at, 'Dy DD Mon HH24:MI'),
        'order_type', kinds[p.kind],
        'overall', p.overall,
        'stars', p.q,
        'comment', p.comment,
        'what_was_wrong', p.reasons,
        'order', p.order_details)) order by p.n)
      from picked p), '[]'::jsonb),
    -- company report only: what groups.branch doesn't have (averages per branch are there)
    'branch_follow_up', case when report_branch is null then (
      select jsonb_agg(jsonb_build_object(
               'branch', b.name,
               'low_ratings_not_contacted', (select count(*) from ai_r r where r.branch_id = b.id and r.period = 'current'
                                             and r.low and r.left_contact and not r.contacted))
             order by b.name)
      from public.branches b
      where b.shop_id = report_shop and (b.active or exists (select 1 from ai_r r where r.branch_id = b.id))) end
  ) into result;

  drop table if exists pg_temp.ai_r;
  return result;
end;
$$;

revoke all on function public.ai_report_stats(text, uuid, uuid, timestamptz, int) from public, anon, authenticated;
grant execute on function public.ai_report_stats(text, uuid, uuid, timestamptz, int) to service_role;


-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════
-- THE SAVED REPORTS, AND WHEN THEY ARE MADE
-- The server function ai-report (supabase/functions/ai-report) writes here; the dashboard's AI REPORTS tab
-- reads. One report per shop, kind, branch (null = the whole shop) and period. A report that failed is saved
-- with `error` instead of `report`, so the tab can say why; the next run tries it again. `usage` (tokens) is
-- what each shop's reports cost on Rately's OpenAI key.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════

create table if not exists public.ai_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  kind text not null check (kind in ('weekly', 'monthly')),
  branch_id uuid references public.branches (id) on delete cascade,  -- null = the whole shop
  period_start date not null,
  period_end date not null,
  period_label text not null,
  stats jsonb not null,  -- the numbers from ai_report_stats (the page draws its header from them)
  report jsonb,          -- the AI's text, after the server's checks
  error text,            -- why it failed (then report is null)
  model text,
  usage jsonb            -- tokens in / out
);
-- reports made before this file are shop #1's
alter table public.ai_reports add column if not exists shop_id uuid references public.shops (id) on delete cascade;
update public.ai_reports set shop_id = (select id from public.shops where slug = 'blend') where shop_id is null;
alter table public.ai_reports alter column shop_id set not null;
drop index if exists public.ai_reports_one_per_period;
drop index if exists public.ai_reports_recent_idx;
create unique index if not exists ai_reports_shop_period on public.ai_reports
  (shop_id, kind, coalesce(branch_id, '00000000-0000-0000-0000-000000000000'::uuid), period_start);
create index if not exists ai_reports_shop_recent_idx on public.ai_reports (shop_id, kind, period_start desc);

alter table public.ai_reports enable row level security;
revoke all on public.ai_reports from anon, authenticated;
grant select, delete on public.ai_reports to authenticated;
-- the server function ai-report reads, saves and replaces reports with the server's own login, and reads
-- whether they are switched on (site_settings "ai_reports", set by the super admin per shop)
grant select, insert, delete on public.ai_reports to service_role;
grant select on public.site_settings to service_role;

-- Who reads which reports of their shop (the dashboard's AI REPORTS tab shows the same):
--   super admin              all of them
--   owner of 2+ branches     only the monthly overview of the shop (branch_id null)
--   owner of 1 branch        all of them (that branch's weekly and monthly: they are its manager too)
--   branch manager           their own branch's weekly and monthly
-- The super admin may delete one (it is made again at the next run).
drop policy if exists "staff read ai reports" on public.ai_reports;
drop policy if exists "admin deletes ai reports" on public.ai_reports;
drop policy if exists "shop staff read ai reports" on public.ai_reports;
drop policy if exists "super admin deletes ai reports" on public.ai_reports;
create policy "shop staff read ai reports" on public.ai_reports
  for select to authenticated using (
    shop_id = (select public.app_shop()) and (
      (select public.app_role()) = 'superadmin'
      or ((select public.app_role()) = 'owner'
          and ((kind = 'monthly' and branch_id is null)
               or (select count(*) from public.branches b where b.active and b.shop_id = (select public.app_shop())) <= 1))
      or ((select public.app_role()) = 'branch' and branch_id = (select public.app_branch()))));
create policy "super admin deletes ai reports" on public.ai_reports
  for delete to authenticated using ((select public.is_superadmin()) and shop_id = (select public.app_shop()));

-- ── The schedule ──────────────────────────────────────────────────────────────────────────────────────
-- Every hour the database looks for shops where it is 9:00: on a Monday they get their weekly reports, on the 1st
-- of the month their monthly ones (each shop in its own time zone). It calls the server function once per shop,
-- with a random password kept here (schema "private", out of the website's reach). The function's address is
-- filled in by the function itself, the first time super admin asks it for something: until then the schedule
-- waits. A shop that is not active, or whose AI reports are switched off, is skipped (nothing goes to OpenAI).
create extension if not exists pg_net with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.ai_report_job (
  id boolean primary key default true check (id),
  function_url text,
  secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
insert into private.ai_report_job (id) values (true) on conflict (id) do nothing;
revoke all on private.ai_report_job from public, anon, authenticated;
alter table private.ai_report_job enable row level security;

-- What the database asked other services, and what they answered (007 reads the answers every 5 minutes, and asks again
-- when one didn't work):
--   service / what   ai: weekly, monthly (write a shop's reports) | telegram: alert (review_id), test, bot (its key)
--   request          pg_net's number of the call
--   state            waiting | arrived | refused (why: in plain words)
create table if not exists private.calls (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  service text not null check (service in ('ai', 'telegram')),
  what text not null,
  shop_id uuid references public.shops (id) on delete cascade,
  review_id uuid,
  chat text, -- (the Telegram chat an alert goes to)
  request bigint,
  sent_at timestamptz not null default now(),
  tries int not null default 1,
  state text not null default 'waiting' check (state in ('waiting', 'arrived', 'refused')),
  why text not null default '',
  ms int
);
alter table private.calls add column if not exists chat text;
create index if not exists calls_waiting_idx on private.calls (id) where state = 'waiting';
create index if not exists calls_shop_idx on private.calls (shop_id, at desc);
revoke all on private.calls from public, anon, authenticated;
alter table private.calls enable row level security;

-- the function checks the password of a scheduled call, and remembers its own address (server only)
create or replace function public.ai_report_job_check(given text, url text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  if url is not null then
    update private.ai_report_job set function_url = url where function_url is distinct from url;
  end if;
  if given is null then return false; end if;
  select given = secret into ok from private.ai_report_job;
  return coalesce(ok, false);
end;
$$;
revoke all on function public.ai_report_job_check(text, text) from public, anon, authenticated;
grant execute on function public.ai_report_job_check(text, text) to service_role;

-- asks the server function for a shop's reports (it answers at once and writes them after). → pg_net's number
create or replace function private.ask_for_reports(shop uuid, kind text) returns bigint
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := j.function_url,
    body := jsonb_build_object('kind', kind, 'scope', 'all', 'shop', shop),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-ai-report-secret', j.secret),
    timeout_milliseconds := 30000)
  from private.ai_report_job j where j.function_url is not null
$$;
revoke all on function private.ask_for_reports(uuid, text) from public, anon, authenticated;

-- the hourly call: select public.run_ai_reports();
-- by hand, every active shop now: select public.run_ai_reports('weekly');
drop function if exists public.run_ai_reports(text);
drop function if exists public.run_ai_reports(text, int);
create or replace function public.run_ai_reports(report_kind text default null) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  job private.ai_report_job%rowtype;
  shop record;
  kind text;
  sent int := 0;
begin
  if report_kind is not null and report_kind not in ('weekly', 'monthly') then
    raise exception 'report_kind must be weekly, monthly or null, not %', report_kind;
  end if;
  select * into job from private.ai_report_job;
  if job.function_url is null then
    return 'Waiting: make one report in super admin first (a shop > Reviews > AI reports).';
  end if;
  for shop in
    select s.id, now() at time zone s.time_zone as local_now
    from public.shops s
    where s.status = 'active'
      and coalesce((select st.value -> 'enabled' from public.site_settings st
                    where st.shop_id = s.id and st.key = 'ai_reports'), 'true') <> 'false'::jsonb
  loop
    for kind in
      select k from unnest(array['weekly', 'monthly']) k
      where k = report_kind
         or (report_kind is null and extract(hour from shop.local_now) = 9
             and case k when 'weekly' then extract(isodow from shop.local_now) = 1 else extract(day from shop.local_now) = 1 end)
    loop
      insert into private.calls (service, what, shop_id, request) values ('ai', kind, shop.id, private.ask_for_reports(shop.id, kind));
      sent := sent + 1;
    end loop;
  end loop;
  return 'Sent ' || sent || '.';
end;
$$;
revoke all on function public.run_ai_reports(text) from public, anon, authenticated;

do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'Could not switch on pg_cron (%). Turn it on in Database > Extensions, then run this file again.', sqlerrm;
  end;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('ai-reports-weekly', 'ai-reports-monthly');
    perform cron.schedule('ai-reports', '0 * * * *', $c$select public.run_ai_reports()$c$);
  end if;
end;
$$;

commit;
