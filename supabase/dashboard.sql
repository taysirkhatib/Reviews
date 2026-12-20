-- DASHBOARD NUMBERS: the database adds up the dashboard's numbers itself and sends only the totals, so the
-- dashboard opens in about a second however many reviews there are (it used to download every review of the
-- period and count them in the browser). Run this whole file once in Supabase > SQL Editor; running it again
-- is safe. Until it has run, the dashboard still works the old way (src/admin/dashboard/lib/summary.js).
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
  k text;
  result jsonb;
begin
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
      select v.*,
             x.ans_sum, x.ans_n,
             (x.ans_n > 0 and (%3$s)) or (x.ans_n = 0 and coalesce(v.contact_phone, '') <> '') as low,
             case when x.ans_n > 0 then least(5, greatest(1, round(x.ans_sum::numeric / x.ans_n)))
                  else least(5, greatest(1, v.overall)) end as score,
             to_char(v.created_at at time zone $4, 'YYYY-MM-DD') as day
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
               'comments', count(*) filter (where coalesce(r.comment, '') <> ''),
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
                               or day::date > coalesce($2 at time zone $4, now() at time zone $4)::date - 91)), '[]'),
      'branches', coalesce((select jsonb_agg(totals || jsonb_build_object('branch', branch_id))
                            from g where by_branch = 0), '[]')
    )
  $q$, answer_sum, answer_n, any_low, substr(q_json, 3))
  into result
  using from_at, to_at, branch, coalesce(tz, 'UTC'), low_max;
  return result;
end;
$$;

revoke all on function public.dashboard_stats(timestamptz, timestamptz, uuid, text[], text, int) from public, anon;
grant execute on function public.dashboard_stats(timestamptz, timestamptz, uuid, text[], text, int) to authenticated;
