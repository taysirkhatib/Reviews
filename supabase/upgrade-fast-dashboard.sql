-- UPGRADE: THE FAST DASHBOARD (December 2026), for a database set up before it.
-- Run this whole file once in Supabase > SQL Editor. It is safe to run again, and it changes no reviews,
-- branches, accounts or settings: it only adds two empty columns, replaces rules and functions, and adds an
-- index only if missing.
-- It runs as one transaction: if any step fails, nothing changes.
--
-- What it does (the same text as in the setup files, which a new database runs instead):
--   1. makes sure the review indexes exist, and adds two empty columns for up to 2 more rated questions
--      (Settings > Questions > ADD QUESTION)                      (from schema.sql)
--   2. the row rules read the account's role once per query, and owners may save the Questions,
--      Effects and Reviews page settings; deleting an added question erases its ratings (from roles.sql)
--   3. the database counts, searches and pages the dashboard's lists, and sends only what's on screen
--      (Overview, Reviews, Follow-up, Customers)                  (all of dashboard.sql)
-- Needs schema.sql and roles.sql to have been run before (once, any older version).

-- Only for a database without shops: the rules of a single shop would mix Rately's shops up (theirs: supabase/migrations/).
do $only$ begin
  if to_regclass('public.shops') is not null then
    raise exception 'This database has many shops. Run the files in supabase/migrations/ instead.';
  end if;
end $only$;

begin;

-- ════ 1. Indexes and the added questions' columns (schema.sql) ═══════════════════════════════════════
-- Speed: the dashboard asks for "reviews between two dates (of one branch), newest first".
create index if not exists reviews_created_at_idx on public.reviews (created_at desc);
create index if not exists reviews_branch_recent_idx on public.reviews (branch_id, created_at desc);
create index if not exists reviews_device_recent_idx on public.reviews (device_id, created_at desc);
-- the Customers page: only reviews that left a phone number (dashboard_customers in dashboard.sql)
create index if not exists reviews_contacts_idx on public.reviews (created_at desc) where contact_phone is not null and contact_phone <> '';
-- the questions added in Settings > Questions (empty until one is added)
alter table public.reviews add column if not exists q4 int check (q4 between 1 and 5);
alter table public.reviews add column if not exists q5 int check (q5 between 1 and 5);


-- ════ 2. Row rules (roles.sql) ═══════════════════════════════════════════════════════════════════════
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


-- ════ 3. The dashboard's functions (dashboard.sql) ═══════════════════════════════════════════════════
-- DASHBOARD NUMBERS: the database adds up the dashboard's numbers itself and sends only the totals, so the
-- dashboard opens in about a second however many reviews there are (it used to download every review of the
-- period and count them in the browser). Run this whole file once in Supabase > SQL Editor; running it again
-- is safe. Until it has run, the dashboard asks for it (only the Calendar and AI reports still work).
--
-- dashboard_stats(from_at, to_at, branch, questions, tz, low_max) → one JSON object:
--   all        the totals of the period (below)
--   days       the same, one per day ("day": "2026-12-20", in the browser's time zone tz); for a period with
--              no start (All time) only the last 90 days, which is what the charts show
--   branches   the same, one per branch ("branch": its id)
--   oldest     the first review's time (where an All-time chart starts)
-- Each total: n reviews · ans_sum / ans_n (every question answer added up / how many: the average rating) ·
-- ov_sum (the stored overall ratings added up: the average of old reviews without question answers) ·
-- satisfied (overall 4–5) · low (a question at or under low_max; with no answers: a phone number left) ·
-- pending (low and not contacted yet) · comments (with a comment) · ov [unhappy 1–2, okay 3, happy 4–5]
-- (overall ratings) · spread [1★ … 5★] (each review's own average, rounded) ·
-- q { question: [sum, answers, unhappy 1–2, okay 3, happy 4–5] }.
-- The same maths as the browser's (lib/summary.js); keep the two in step.
--
-- It runs as the person signed in, so the rules in roles.sql still decide which reviews they may count: a
-- branch account only ever gets its own branch's numbers.

-- ════ CUSTOM LOGINS ═══════════════════════════════════════════════════════════════════════════════════
-- A login with the role "custom" opens only the pages super admin switched on for it: app_metadata.pages, the keys in
-- src/core/loginPages.js. Everybody else: always true.
create or replace function public.can_open(variadic pages text[]) returns boolean
language sql stable set search_path = public as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'custom'
    or coalesce(auth.jwt() -> 'app_metadata' -> 'pages' ?| pages, false)
$$;
-- Each function below starts with it: stops a custom login that has none of these pages. For one that has, the rules of
-- the reviews table (migrations/005) let this one request read them: asking the table itself would show phone numbers too.
create or replace function public.open_page(variadic pages text[]) returns void
language plpgsql stable set search_path = public as $$
begin
  if not public.can_open(variadic pages) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform set_config('rately.page', 'on', true);
end;
$$;
revoke all on function public.can_open(text[]), public.open_page(text[]) from public, anon;
grant execute on function public.can_open(text[]), public.open_page(text[]) to authenticated;


create or replace function public.dashboard_stats(
  from_at timestamptz,
  to_at timestamptz,
  branch uuid default null,
  questions text[] default '{}',
  tz text default 'UTC',
  low_max int default 2
) returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  keys text[];
  answer_sum text := '0';
  answer_n text := '0';
  any_low text := 'false';
  q_json text := '';
  q_cols text := '';
  k text;
  result jsonb;
begin
  perform public.open_page('overview', 'reviews', 'followup', 'calendar', 'branches', 'questions');
  -- a time zone the database doesn't know (an unusual browser) counts days in UTC instead of failing
  begin
    perform now() at time zone tz;
  exception when others then
    tz := 'UTC';
  end;

  -- only real question columns (a whole-number column of reviews other than overall), in the order given
  select coalesce(array_agg(u.k order by u.o), '{}') into keys
  from unnest(questions) with ordinality u(k, o)
  where u.k <> 'overall' and exists (
    select 1 from pg_attribute a
    where a.attrelid = 'public.reviews'::regclass and a.attname = u.k and a.attnum > 0 and not a.attisdropped
      and a.atttypid = 'int4'::regtype);

  foreach k in array keys loop
    q_cols := q_cols || format(', v.%I', k);
    answer_sum := answer_sum || format(' + coalesce(nullif(v.%I, 0), 0)', k);
    answer_n := answer_n || format(' + (nullif(v.%I, 0) is not null)::int', k);
    any_low := any_low || format(' or coalesce(nullif(v.%I, 0) <= $5, false)', k);
    q_json := q_json || format(
      ', %L, jsonb_build_array(sum(nullif(r.%1$I, 0)), count(nullif(r.%1$I, 0)), '
      || 'count(*) filter (where nullif(r.%1$I, 0) <= 2), count(*) filter (where r.%1$I = 3), '
      || 'count(*) filter (where r.%1$I >= 4))', k, k);
  end loop;

  execute format($q$
    with r as (
      -- only the columns counted (a narrow row to sort), the day as a date ("2026-12-20" in JSON)
      select v.created_at, v.branch_id, v.overall, v.contacted, coalesce(v.comment, '') <> '' as has_comment%5$s,
             x.ans_sum, x.ans_n,
             (x.ans_n > 0 and (%3$s)) or (x.ans_n = 0 and coalesce(v.contact_phone, '') <> '') as low,
             case when x.ans_n > 0 then least(5, greatest(1, floor(x.ans_sum::float8 / x.ans_n + 0.5)))
                  else least(5, greatest(1, v.overall)) end as score,
             (v.created_at at time zone $4)::date as day
      from public.reviews v
      cross join lateral (select %1$s as ans_sum, %2$s as ans_n) x
      where ($1 is null or v.created_at >= $1) and ($2 is null or v.created_at < $2)
        and ($3 is null or v.branch_id = $3)
    ),
    g as (
      select grouping(r.day) as by_day, grouping(r.branch_id) as by_branch, r.day, r.branch_id,
             jsonb_build_object(
               'n', count(*),
               'ans_sum', coalesce(sum(r.ans_sum), 0), 'ans_n', coalesce(sum(r.ans_n), 0),
               'ov_sum', coalesce(sum(r.overall), 0),
               'satisfied', count(*) filter (where r.overall >= 4),
               'low', count(*) filter (where r.low),
               'pending', count(*) filter (where r.low and not coalesce(r.contacted, false)),
               'comments', count(*) filter (where r.has_comment),
               'ov', jsonb_build_array(count(*) filter (where nullif(r.overall, 0) <= 2), count(*) filter (where r.overall = 3),
                                       count(*) filter (where r.overall >= 4)),
               'spread', jsonb_build_array(count(*) filter (where r.score = 1), count(*) filter (where r.score = 2),
                                           count(*) filter (where r.score = 3), count(*) filter (where r.score = 4),
                                           count(*) filter (where r.score = 5)),
               'q', jsonb_build_object(%4$s)
             ) as totals,
             min(r.created_at) as oldest
      from r
      group by grouping sets ((), (r.day), (r.branch_id))
    )
    select jsonb_build_object(
      'all', coalesce((select totals from g where by_day = 1 and by_branch = 1),
                      '{"n": 0, "ans_sum": 0, "ans_n": 0, "ov_sum": 0, "satisfied": 0, "low": 0, "pending": 0,
                        "comments": 0, "ov": [0, 0, 0], "spread": [0, 0, 0, 0, 0], "q": {}}'::jsonb),
      'oldest', (select oldest from g where by_day = 1 and by_branch = 1),
      'days', coalesce((select jsonb_agg(totals || jsonb_build_object('day', day) order by day)
                        from g where by_day = 0
                          and ($1 is not null
                               or day > coalesce($2 at time zone $4, now() at time zone $4)::date - 91)), '[]'),
      'branches', coalesce((select jsonb_agg(totals || jsonb_build_object('branch', branch_id))
                            from g where by_branch = 0), '[]')
    )
  $q$, answer_sum, answer_n, any_low, substr(q_json, 3), q_cols)
  into result
  using from_at, to_at, branch, coalesce(tz, 'UTC'), low_max;
  return result;
end;
$$;

revoke all on function public.dashboard_stats(timestamptz, timestamptz, uuid, text[], text, int) from public, anon;
grant execute on function public.dashboard_stats(timestamptz, timestamptz, uuid, text[], text, int) to authenticated;


-- ═══ THE LISTS: Reviews, Follow-up and Customers, one page at a time ════════════════════════════════════
-- The dashboard doesn't download every review of the period: the database searches, filters, counts and
-- sorts, and sends the totals plus only the reviews (or customers) on screen, so a page stays small and quick
-- however many reviews there are. Like dashboard_stats they run as the person signed in, so the rules in
-- roles.sql still decide which reviews they may see.
--
-- filters (jsonb, every key optional):
--   search     text to find in the comment, name, phone, order, "What was wrong?" and the added boxes
--   metric     'overall' or a question key: the column the star filter looks at
--   stars      'all', '1' … '5', or 'low' (at or under low_max)
--   comment    true: only reviews with a comment
--   type       'all' or an order type key (reviews without one count as default_type)
--   low        true: only low ratings (Follow-up)
--   contacted  true / false: only contacted / not yet (Follow-up)
--   phone      true: only reviews that left a phone number
-- The same rules as the browser used (src/admin/dashboard/lib/stats.js isLow, core/format.js averageScore).

-- The SQL pieces the lists share, built from the questions (only real question columns) and the filters.
create or replace function public.review_sql(
  questions text[], low_max int, filters jsonb default '{}', default_type text default 'inhouse',
  out keys text[], out ans_sum text, out ans_n text, out low text, out base text, out stars text, out metric text
)
language plpgsql stable security invoker set search_path = public as $$
declare
  f jsonb := coalesce(filters, '{}');
  star text := coalesce(f ->> 'stars', 'all');
  any_low text := 'false';
  cols text[];
  pattern text;
  quick boolean; -- the search has nothing JSON writes differently: a cheap first look at the whole JSON text
  k text;
begin
  select coalesce(array_agg(a.attname::text), '{}') into cols
  from pg_attribute a where a.attrelid = 'public.reviews'::regclass and a.attnum > 0 and not a.attisdropped;
  select coalesce(array_agg(u.k order by u.o), '{}') into keys
  from unnest(questions) with ordinality u(k, o)
  where u.k <> 'overall' and exists (
    select 1 from pg_attribute a
    where a.attrelid = 'public.reviews'::regclass and a.attname = u.k and a.attnum > 0 and not a.attisdropped
      and a.atttypid = 'int4'::regtype);

  ans_sum := '0';
  ans_n := '0';
  foreach k in array keys loop
    ans_sum := ans_sum || format(' + coalesce(nullif(v.%I, 0), 0)', k);
    ans_n := ans_n || format(' + (nullif(v.%I, 0) is not null)::int', k);
    any_low := any_low || format(' or nullif(v.%I, 0) <= %s', k, low_max);
  end loop;
  -- low: any question at or under low_max; a review without answers: a phone number left
  low := format('(case when (%s) > 0 then coalesce(%s, false) else coalesce(v.contact_phone, '''') <> '''' end)', ans_n, any_low);

  base := 'true';
  if btrim(coalesce(f ->> 'search', '')) <> '' then
    pattern := '%' || replace(replace(replace(btrim(f ->> 'search'), '\', '\\'), '%', '\%'), '_', '\_') || '%';
    quick := btrim(f ->> 'search') !~ '["\\[:cntrl:]]';
    base := base || format(' and (v.comment ilike %1$L or v.contact_name ilike %1$L%4$s'
      || ' or v.order_details ilike %1$L%2$s%3$s)', pattern,
      case when 'reasons' = any(cols)
        then format(' or (%2$sexists (select 1 from jsonb_each_text(v.reasons) e where e.value ilike %1$L))', pattern,
                    case when quick then format('v.reasons::text ilike %L and ', pattern) else '' end) else '' end,
      case when 'answers' = any(cols)
        then format(' or (%2$sexists (select 1 from jsonb_each_text(v.answers) e where e.value ilike %1$L))', pattern,
                    case when quick then format('v.answers::text ilike %L and ', pattern) else '' end) else '' end,
      case when public.can_open('followup', 'customers') then format(' or v.contact_phone ilike %L', pattern) else '' end);
  end if;
  if f ->> 'comment' = 'true' then base := base || ' and v.comment <> '''''; end if;
  if coalesce(f ->> 'type', 'all') <> 'all' then
    -- (takeaway: the whole QR code, with what its guests picked: src/core/orderTypes.js)
    base := base || format(' and coalesce(v.order_type, %L) = any (%L)', default_type,
      case f ->> 'type' when 'takeaway' then array['takeaway', 'pickup', 'delivery'] else array[f ->> 'type'] end);
  end if;
  if f ->> 'low' = 'true' then base := base || ' and ' || low; end if;
  if f ->> 'contacted' in ('true', 'false') then base := base || ' and v.contacted = ' || (f ->> 'contacted'); end if;
  if f ->> 'phone' = 'true' then base := base || ' and v.contact_phone <> '''''; end if;

  metric := case when f ->> 'metric' = any(keys) then format('v.%I', f ->> 'metric') else 'v.overall' end;
  stars := case
    when star = 'high' then format('%s >= 4', metric)
    when star = 'low' then format('coalesce(nullif(%s, 0) <= %s, false)', metric, low_max)
    when star ~ '^[1-5]$' then format('%s = %s', metric, star)
    else 'true' end;
end;
$$;

-- REVIEWS' TOTALS for the period and filters → { total (every review of the period), types { order type: n },
-- stars { all, '1' … '5', low: how many each star filter would leave }, all { n, ans_sum, ans_n, ov_sum, ov_n,
-- comments, comments_today, low, pending } (the matching reviews), days [{ day, n, ans_sum, ans_n, ov_sum, ov_n,
-- tones [happy 4+, okay 3+, unhappy] }] newest first (the matching reviews by day, in the browser's time zone tz) }.
create or replace function public.dashboard_reviews(
  from_at timestamptz, to_at timestamptz, branch uuid default null, questions text[] default '{}',
  tz text default 'UTC', low_max int default 2, filters jsonb default '{}', default_type text default 'inhouse'
) returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  p record;
  result jsonb;
begin
  perform public.open_page('reviews');
  begin
    perform now() at time zone tz;
  exception when others then
    tz := 'UTC';
  end;
  p := public.review_sql(questions, low_max, filters, default_type);
  -- one pass over the period: the totals (), each day, and each order type, all at once
  execute format($q$
    with s as (
      select v.overall, v.contacted, coalesce(v.order_type, $5) as t, coalesce(v.comment <> '', false) as cm, %1$s as m,
             x.ans_sum, x.ans_n, %2$s as low, (%3$s) as base_ok, (%4$s) as st,
             (v.created_at at time zone $4)::date as day,
             case when x.ans_n > 0 then x.ans_sum::float8 / x.ans_n else coalesce(nullif(v.overall, 0), 0) end as score
      from public.reviews v
      cross join lateral (select %5$s as ans_sum, %6$s as ans_n) x
      where ($1 is null or v.created_at >= $1) and ($2 is null or v.created_at < $2)
        and ($3 is null or v.branch_id = $3)
      offset 0 -- (each review's values are worked out once, not again in every count below)
    ),
    g as (
      select grouping(day) as by_day, grouping(t) as by_type, day, t, count(*) as total,
             count(*) filter (where base_ok) as s_all, count(*) filter (where base_ok and m = 1) as s1,
             count(*) filter (where base_ok and m = 2) as s2, count(*) filter (where base_ok and m = 3) as s3,
             count(*) filter (where base_ok and m = 4) as s4, count(*) filter (where base_ok and m = 5) as s5,
             count(*) filter (where base_ok and nullif(m, 0) <= $6) as s_low,
             count(*) filter (where base_ok and st) as n, coalesce(sum(ans_sum) filter (where base_ok and st), 0) as ans_sum,
             coalesce(sum(ans_n) filter (where base_ok and st), 0) as ans_n, coalesce(sum(nullif(overall, 0)) filter (where base_ok and st), 0) as ov_sum,
             count(nullif(overall, 0)) filter (where base_ok and st) as ov_n, count(*) filter (where base_ok and st and cm) as comments,
             count(*) filter (where base_ok and st and cm and day = (now() at time zone $4)::date) as comments_today,
             count(*) filter (where base_ok and st and low) as low, count(*) filter (where base_ok and st and low and not contacted) as pending,
             count(*) filter (where base_ok and st and score >= 4) as happy, count(*) filter (where base_ok and st and score >= 3 and score < 4) as okay,
             count(*) filter (where base_ok and st and score < 3) as unhappy
      from s
      group by grouping sets ((), (day), (t))
    )
    select jsonb_build_object(
      'total', g.total,
      'types', (select coalesce(jsonb_object_agg(y.t, y.total), '{}') from g y where y.by_type = 0),
      'stars', jsonb_build_object('all', g.s_all, '1', g.s1, '2', g.s2, '3', g.s3, '4', g.s4, '5', g.s5, 'low', g.s_low),
      'all', jsonb_build_object('n', g.n, 'ans_sum', g.ans_sum, 'ans_n', g.ans_n, 'ov_sum', g.ov_sum, 'ov_n', g.ov_n,
               'comments', g.comments, 'comments_today', g.comments_today, 'low', g.low, 'pending', g.pending),
      'days', (select coalesce(jsonb_agg(jsonb_build_object('day', to_char(d.day, 'YYYY-MM-DD'), 'n', d.n, 'ans_sum', d.ans_sum,
                 'ans_n', d.ans_n, 'ov_sum', d.ov_sum, 'ov_n', d.ov_n, 'tones', jsonb_build_array(d.happy, d.okay, d.unhappy))
                 order by d.day desc), '[]')
               from g d where d.by_day = 0 and d.n > 0)
    )
    from g where g.by_day = 1 and g.by_type = 1
  $q$, p.metric, p.low, p.base, p.stars, p.ans_sum, p.ans_n)
  into result
  using from_at, to_at, branch, coalesce(tz, 'UTC'), coalesce(default_type, 'inhouse'), low_max;
  return result;
end;
$$;

-- ONE PAGE of the matching reviews, newest first (then by id, so pages never overlap): `take` (at most 1,000)
-- after skipping `skip`, or after the review (after_at, after_id) for reading on through a long list (exports).
-- A JSON array of reviews (every column but device_id).
create or replace function public.dashboard_review_rows(
  from_at timestamptz, to_at timestamptz, branch uuid default null, questions text[] default '{}',
  low_max int default 2, filters jsonb default '{}', default_type text default 'inhouse',
  skip int default 0, take int default 50, after_at timestamptz default null, after_id uuid default null
) returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  p record;
  result jsonb;
begin
  perform public.open_page('overview', 'reviews', 'followup', 'calendar', 'reviews-page');
  p := public.review_sql(questions, low_max, filters, default_type);
  execute format($q$
    select coalesce(jsonb_agg(to_jsonb(r) - $8 order by r.created_at desc, r.id desc), '[]')
    from (
      select v.* from public.reviews v
      where ($1 is null or v.created_at >= $1) and ($2 is null or v.created_at < $2)
        and ($3 is null or v.branch_id = $3)
        and ($4 is null or (v.created_at, v.id) < ($4, $5))
        and (%1$s) and (%2$s)
      order by v.created_at desc, v.id desc
      offset $6 limit $7
    ) r
  $q$, p.base, p.stars)
  into result
  using from_at, to_at, branch, after_at, after_id, greatest(coalesce(skip, 0), 0), least(greatest(coalesce(take, 50), 0), 1000),
        -- (phone numbers are for Follow-up and Customers)
        case when public.can_open('followup', 'customers') then array['device_id'] else array['device_id', 'contact_phone'] end;
  return result;
end;
$$;

-- FOLLOW-UP'S TOTALS: the low ratings of the period → { all, done (contacted), q { question: how many rated it
-- low }, days [{ day, n }] newest first: the list's days for filters (contacted, phone) }.
create or replace function public.dashboard_followup(
  from_at timestamptz, to_at timestamptz, branch uuid default null, questions text[] default '{}',
  tz text default 'UTC', low_max int default 2, filters jsonb default '{}'
) returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  p record;
  l record;
  flags text := '';
  counts text := '';
  i int := 0;
  k text;
  result jsonb;
begin
  perform public.open_page('followup');
  begin
    perform now() at time zone tz;
  exception when others then
    tz := 'UTC';
  end;
  p := public.review_sql(questions, low_max);
  l := public.review_sql(questions, low_max, filters);
  foreach k in array p.keys loop
    i := i + 1;
    flags := flags || format(', coalesce(nullif(v.%I, 0) <= %s, false) as q%s', k, low_max, i);
    counts := counts || format(', %L, count(*) filter (where q%s)', k, i);
  end loop;
  execute format($q$
    with s as materialized (
      select v.contacted, (%1$s) as listed, to_char(v.created_at at time zone $4, 'YYYY-MM-DD') as day %2$s
      from public.reviews v
      where ($1 is null or v.created_at >= $1) and ($2 is null or v.created_at < $2)
        and ($3 is null or v.branch_id = $3) and %3$s
    )
    select jsonb_build_object(
      'all', count(*), 'done', count(*) filter (where contacted),
      'q', jsonb_build_object(%4$s),
      'days', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'n', n) order by day desc), '[]')
               from (select day, count(*) as n from s where listed group by day) z))
    from s
  $q$, l.base, flags, p.low, substr(counts, 3))
  into result
  using from_at, to_at, branch, coalesce(tz, 'UTC');
  return result;
end;
$$;

-- CUSTOMERS: every review that left a phone number (all time), one customer per number however it was typed
-- (03 123 456 = +961 3 123 456: the same digits with the country code, like phoneDigits() in core/format.js).
-- → { counts { all, happy, unhappy }, n (matching search and mood), rows: one page of customers, the most
-- recently seen first: { key, name, phone, visits, first, last, average, usualOrder, branchId, happy } }.
-- happy: their latest rating wasn't low. Name: the newest one given; usual order and branch: the most frequent
-- (ties: the newest), as the dashboard always counted them.
-- only_keys: just { n, keys } of every matching customer (SELECT ALL). pick: only these customers, every one of them.
-- since / until: only customers who rated in that time (LAST VISIT: last 7 days, a day, a range; until is
-- exclusive, either may be null); counts follow it too. (Older versions, without them, are dropped first.)
drop function if exists public.dashboard_customers(uuid, text[], int, text, text, text, int, int, boolean, text[]);
drop function if exists public.dashboard_customers(uuid, text[], int, text, text, text, int, int, boolean, text[], timestamptz);
create or replace function public.dashboard_customers(
  branch uuid default null, questions text[] default '{}', low_max int default 2, country_code text default '961',
  search text default '', mood text default 'all', skip int default 0, take int default 100,
  only_keys boolean default false, pick text[] default null, since timestamptz default null, until timestamptz default null
) returns jsonb
language plpgsql stable security invoker set search_path = public set work_mem = '64MB' as $$
declare
  p record;
  q text := lower(btrim(coalesce(search, '')));
  result jsonb;
begin
  perform public.open_page('customers');
  p := public.review_sql(questions, low_max);
  execute format($q$
    with c as materialized (
      select v.id, v.created_at, v.branch_id, v.overall, v.order_details, v.contact_name, v.contact_phone, x.ans_sum, x.ans_n,
             %1$s as low,
             case when left(x.cleaned, 1) = '+' then substr(x.cleaned, 2)
                  when left(x.cleaned, 2) = '00' then substr(x.cleaned, 3)
                  else $2 || ltrim(x.cleaned, '0') end as key
      from public.reviews v
      cross join lateral (select %2$s as ans_sum, %3$s as ans_n, regexp_replace(v.contact_phone, '[^0-9+]', '', 'g') as cleaned) x
      where v.contact_phone <> '' and ($1 is null or v.branch_id = $1) and v.contact_phone ~ '\S'
    ),
    -- (the newest phone and name are tidied once per customer, not on every review)
    g as (
      select key, visits, first, last, happy, ans_sum, ans_n, ov_sum, ov_n, seen,
             btrim(regexp_replace(phone, '\s+', ' ', 'g')) as phone,
             coalesce(btrim(regexp_replace(name, '\s+', ' ', 'g')), '') as name
      from (
        select key, count(*) as visits, min(created_at) as first, max(created_at) as last,
               (array_agg(contact_phone order by created_at desc, id))[1] as phone,
               (array_agg(contact_name order by created_at desc, id) filter (where contact_name ~ '\S'))[1] as name,
               not (array_agg(low order by created_at desc, id))[1] as happy,
               sum(ans_sum) as ans_sum, sum(ans_n) as ans_n, sum(nullif(overall, 0)) as ov_sum, count(nullif(overall, 0)) as ov_n,
               bool_or(($9::timestamptz is null or created_at >= $9) and ($10::timestamptz is null or created_at < $10)) as seen
        from c group by key
      ) t
    ),
    m as (
      select g.* from g
      where ($3 = '' or strpos(lower(g.name), $3) > 0
             or ($4 <> '' and strpos(regexp_replace(g.phone, '\D', '', 'g'), $4) > 0))
        and (coalesce($5, 'all') not in ('happy', 'unhappy') or g.happy = ($5 = 'happy'))
        and ($8::text[] is null or g.key = any($8))
        and g.seen
    )
    %4$s
  $q$, p.low, p.ans_sum, p.ans_n,
    case when only_keys then $k$
      select jsonb_build_object('n', count(*), 'keys', coalesce(jsonb_agg(key order by last desc, key), '[]')) from m
    $k$ else $r$,
    page as (
      select * from m order by last desc, key offset $6 limit $7
    ),
    o as (
      select c.key, w.kind, w.val, count(*) over (partition by c.key, w.kind, lower(w.val)) as cnt,
             row_number() over (partition by c.key, w.kind order by c.created_at desc, c.id) as pos,
             row_number() over (partition by c.key, w.kind, lower(w.val) order by c.created_at desc, c.id) as occ
      from c
      cross join lateral (values ('order', btrim(regexp_replace(coalesce(c.order_details, ''), '\s+', ' ', 'g'))),
                                 ('branch', coalesce(c.branch_id::text, ''))) w(kind, val)
      where c.key in (select key from page) and w.val <> ''
    ),
    best as (
      select distinct on (key, kind) key, kind, val
      from (select o.*, max(cnt) over (partition by key, kind) as top from o) t
      where occ = top
      order by key, kind, pos
    )
    select jsonb_build_object(
      'counts', (select jsonb_build_object('all', count(*), 'happy', count(*) filter (where happy),
                   'unhappy', count(*) filter (where not happy)) from g where seen),
      'n', (select count(*) from m),
      'rows', (select coalesce(jsonb_agg(jsonb_build_object(
                 'key', page.key, 'name', page.name, 'phone', page.phone, 'visits', page.visits, 'first', page.first,
                 'last', page.last, 'happy', page.happy,
                 'average', case when page.ans_n > 0 then page.ans_sum::numeric / page.ans_n
                                 when page.ov_n > 0 then page.ov_sum::numeric / page.ov_n else 0 end,
                 'usualOrder', coalesce((select val from best where best.key = page.key and kind = 'order'), ''),
                 'branchId', (select val from best where best.key = page.key and kind = 'branch'))
               order by page.last desc, page.key), '[]') from page))
    $r$ end)
  into result
  using branch, coalesce(country_code, ''), q, regexp_replace(q, '\D', '', 'g'), mood, greatest(coalesce(skip, 0), 0),
        case when pick is null then greatest(coalesce(take, 100), 0) end, pick, since, until;
  return result;
end;
$$;

-- ONE CUSTOMER'S VISITS (the Customers tab's history popup): every review left with their number (customer: the
-- key from dashboard_customers), newest first, at most `take` (up to 500). A JSON array of reviews (every column
-- but device_id). Runs as the person signed in: a branch account only gets its own branch's visits.
create or replace function public.dashboard_customer_visits(
  customer text, branch uuid default null, country_code text default '961', take int default 200
) returns jsonb
language sql stable security invoker set search_path = public as $$
  select public.open_page('customers');
  select coalesce(jsonb_agg(to_jsonb(v) - 'device_id' order by v.created_at desc, v.id desc), '[]')
  from (
    select r.* from public.reviews r
    cross join lateral (select regexp_replace(r.contact_phone, '[^0-9+]', '', 'g') as cleaned) x
    where r.contact_phone <> '' and r.contact_phone ~ '\S' and (branch is null or r.branch_id = branch)
      and customer = case when left(x.cleaned, 1) = '+' then substr(x.cleaned, 2)
                          when left(x.cleaned, 2) = '00' then substr(x.cleaned, 3)
                          else coalesce(country_code, '') || ltrim(x.cleaned, '0') end -- (the same key as above)
    order by r.created_at desc, r.id desc
    limit least(greatest(coalesce(take, 200), 1), 500)
  ) v
$$;

revoke all on function public.review_sql(text[], int, jsonb, text) from public, anon;
revoke all on function public.dashboard_reviews(timestamptz, timestamptz, uuid, text[], text, int, jsonb, text) from public, anon;
revoke all on function public.dashboard_review_rows(timestamptz, timestamptz, uuid, text[], int, jsonb, text, int, int, timestamptz, uuid) from public, anon;
revoke all on function public.dashboard_followup(timestamptz, timestamptz, uuid, text[], text, int, jsonb) from public, anon;
revoke all on function public.dashboard_customers(uuid, text[], int, text, text, text, int, int, boolean, text[], timestamptz, timestamptz) from public, anon;
revoke all on function public.dashboard_customer_visits(text, uuid, text, int) from public, anon;
grant execute on function public.review_sql(text[], int, jsonb, text) to authenticated;
grant execute on function public.dashboard_reviews(timestamptz, timestamptz, uuid, text[], text, int, jsonb, text) to authenticated;
grant execute on function public.dashboard_review_rows(timestamptz, timestamptz, uuid, text[], int, jsonb, text, int, int, timestamptz, uuid) to authenticated;
grant execute on function public.dashboard_followup(timestamptz, timestamptz, uuid, text[], text, int, jsonb) to authenticated;
grant execute on function public.dashboard_customers(uuid, text[], int, text, text, text, int, int, boolean, text[], timestamptz, timestamptz) to authenticated;
grant execute on function public.dashboard_customer_visits(text, uuid, text, int) to authenticated;

commit;
