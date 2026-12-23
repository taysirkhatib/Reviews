-- AI REPORT TEST DATA: three made-up branches with problems planted on purpose, to check that the AI reports
-- find what is really there and don't invent what isn't. Use a TEST Supabase project only: it adds about 2,700
-- reviews, and changes the company's numbers. Paste this whole file into the SQL Editor
-- and run it; the result lists what was added. Running it again replaces the earlier AI test data.
-- supabase/remove-ai-test-data.sql deletes all of it (reviews and the three branches).
--
-- Every row carries the hidden device id 00000000-0000-4000-8000-0000000000a1 (test-data.sql uses …0500), so
-- only these rows are ever removed. The dates move with today (Beirut time): "last week" is always the last
-- full Monday–Sunday week, "last month" the last full calendar month.
--
-- WHAT IS PLANTED (what a good report should find):
--   Hamra (AI test)      ~12 reviews a day. From the start of LAST MONTH, takeaway orders between 7:00 and 10:00
--                        get slow (Speed 2–3 stars, comments about the morning queue).
--                        LAST WEEK it gets much worse (Speed mostly 1–2). In-house and the rest of the day: fine.
--   Achrafieh (AI test)  ~10 reviews a day, steady: same mix every week, NO problem. A good report finds nothing
--                        wrong here. Positive: from last month, the new pistachio latte keeps being praised, and
--                        customers keep asking for oat milk (in comments).
--   Verdun (AI test)     ~1 review every two days. Too little to find patterns: the report must say so.
-- Everything else is random noise (about 70% happy, 18% mixed, 12% unhappy, like test-data.sql).
--
-- They go to the shop blend (another shop: its address name on the ✏️ line below). speed, staff and coffee are
-- every shop's three question columns.
-- The rating limits and the Telegram alert are switched off while the rows are added (no messages are sent)
-- and back on at the end. It all runs as one block: if anything fails, nothing is added.

do $seed$
declare
  shop uuid := (select id from public.shops where slug = 'blend');  -- ✏️ the shop's address name
  tz constant text := 'Asia/Beirut';
  marker constant uuid := '00000000-0000-4000-8000-0000000000a1';
  today date := (now() at time zone tz)::date;
  last_week_start date := (date_trunc('week', now() at time zone tz) - interval '7 days')::date;
  last_month_start date := (date_trunc('month', now() at time zone tz) - interval '1 month')::date;
  hamra uuid;
  achrafieh uuid;
  verdun uuid;
  has_telegram boolean;
begin
  if shop is null then
    raise exception 'No shop with that address name.';
  end if;
  select exists (select 1 from pg_trigger
                 where tgname = 'reviews_telegram_alert' and tgrelid = 'public.reviews'::regclass)
    into has_telegram;

  alter table public.reviews disable trigger reviews_limits;
  if has_telegram then
    alter table public.reviews disable trigger reviews_telegram_alert;
  end if;

  -- running it again replaces the earlier AI test data
  delete from public.reviews where device_id = marker;

  insert into public.branches (shop_id, code, name) values
    (shop, 'ai-test-hamra', 'Hamra (AI test)'),
    (shop, 'ai-test-achrafieh', 'Achrafieh (AI test)'),
    (shop, 'ai-test-verdun', 'Verdun (AI test)')
  on conflict (shop_id, code) do update set active = true;
  select id into hamra from public.branches where shop_id = shop and code = 'ai-test-hamra';
  select id into achrafieh from public.branches where shop_id = shop and code = 'ai-test-achrafieh';
  select id into verdun from public.branches where shop_id = shop and code = 'ai-test-verdun';

  -- one item from a list, at random
  create or replace function pg_temp.pick(items text[]) returns text language sql volatile as
    $f$ select items[1 + floor(random() * array_length(items, 1))::int] $f$;

  -- ── REVIEWS ──────────────────────────────────────────────────────────────────────────────────────
  with branch_list(branch, branch_id, per_day) as (
    values ('hamra', hamra, 12.0), ('achrafieh', achrafieh, 10.0), ('verdun', verdun, 0.5)
  ),
  days as (
    select today - g as day from generate_series(0, 119) g
  ),
  day_counts as materialized (  -- how many reviews each branch gets that day (a fresh draw per day)
    select b.branch, b.branch_id, d.day, round(b.per_day * (0.6 + random() * 0.8))::int as n
    from branch_list b cross join days d
  ),
  slots as materialized (
    select c.branch, c.branch_id, c.day
    from day_counts c
    cross join lateral generate_series(1, c.n) i
  ),
  timed as materialized (
    select s.*,
           7 + floor(power(random(), 1.5) * 15)::int as hour,  -- 7:00–21:59, busier in the morning
           floor(random() * 60)::int as minute,
           random() as type_roll,
           random() as mood_roll
    from slots s
  ),
  shaped as materialized (
    select t.branch, t.branch_id, t.day, t.hour,
           ((t.day + make_interval(hours => t.hour, mins => t.minute)) at time zone tz) as created_at,
           case when t.type_roll < 0.05 then null when t.type_roll < 0.52 then 'takeaway' else 'inhouse' end
             as order_type,
           case when t.mood_roll < 0.70 then 'happy' when t.mood_roll < 0.88 then 'mixed' else 'unhappy' end
             as mood
    from timed t
  ),
  flagged as materialized (
    select s.*,
           s.branch = 'hamra' and s.order_type = 'takeaway' and s.hour between 7 and 9
             and s.day >= last_month_start as rush,                 -- the planted morning problem
           s.day >= last_week_start as severe                       -- much worse from last week on
    from shaped s
    where s.created_at < now() - interval '5 minutes'
  ),
  stars as materialized (
    select f.*,
           case
             when f.rush and f.severe and random() < 0.8 then 1 + (random() < 0.5)::int
             when f.rush and not f.severe and random() < 0.55 then 2 + (random() < 0.5)::int
             when f.mood = 'happy' then 4 + (random() < 0.65)::int
             when f.mood = 'mixed' then 2 + floor(random() * 4)::int
             else 1 + floor(random() * 3)::int
           end as speed,
           case f.mood when 'happy' then 4 + (random() < 0.70)::int when 'mixed' then 2 + floor(random() * 4)::int
                       else 1 + floor(random() * 3)::int end as staff,
           case f.mood when 'happy' then 4 + (random() < 0.75)::int when 'mixed' then 2 + floor(random() * 4)::int
                       else 1 + floor(random() * 3)::int end as coffee
    from flagged f
  ),
  ready as materialized (
    select s.*,
           s.rush and s.speed <= 3 as rush_hit,
           s.branch = 'achrafieh' and s.day >= last_month_start and s.mood = 'happy' and random() < 0.3
             as pistachio,
           s.branch = 'achrafieh' and s.day >= last_month_start and random() < 0.06 as oat_milk,
           least(s.speed, s.staff, s.coffee) <= 2 and random() < 0.5 as leaves_contact,
           random() as comment_roll
    from stars s
  )
  insert into public.reviews
    (created_at, branch_id, shop_id, device_id, order_type, speed, staff, coffee, overall, comment, reasons,
     order_details, contact_name, contact_phone, contacted)
  select
    r.created_at,
    r.branch_id,
    shop,
    marker,
    r.order_type,
    r.speed, r.staff, r.coffee,
    round((r.speed + r.staff + r.coffee) / 3.0)::int,
    case
      when r.rush_hit and r.comment_roll < 0.8 then pg_temp.pick(array[
        'Waited over 20 minutes at the window this morning.', 'Morning line is crazy, I was late for work.',
        'Only one person at the takeaway window at 8am?', 'Took forever this morning, coffee was fine though.',
        'Third time this week the morning queue is this slow.', 'Ordered takeaway and still waited 15 minutes.',
        'الصبح الانتظار صار طويل كتير', 'Great coffee but mornings are way too slow now.'])
      when r.pistachio and r.comment_roll < 0.85 then pg_temp.pick(array[
        'The new pistachio latte is amazing!', 'Pistachio latte is my new favourite.',
        'Came back just for the pistachio latte.', 'لاتيه الفستق رهيب', 'Loved the pistachio latte, please keep it.'])
      when r.oat_milk then pg_temp.pick(array[
        'Please add oat milk.', 'Do you have plant-based milk? Oat would be great.', 'Oat milk option please!',
        'Would love an oat milk latte here.'])
      when r.comment_roll < case r.mood when 'happy' then 0.25 when 'mixed' then 0.45 else 0.75 end then
        pg_temp.pick(case r.mood
          when 'happy' then array['Great coffee and super quick, thank you!', 'Best coffee in the area.',
            'Lovely staff as always ♡', 'Perfect latte this morning.', 'Fast and friendly, see you tomorrow!',
            'The iced Spanish latte is amazing.', 'قهوة رائعة وخدمة ممتازة', 'خدمة سريعة وموظفين لطفاء']
          when 'mixed' then array['Coffee was good but a bit pricey.', 'Latte was a bit cold today.',
            'Friendly staff, a bit slow today.', 'Good, but my order was missing the sugar.',
            'القهوة طيبة بس الكوب كان مش مليان']
          else array['Wrong order and nobody apologised.', 'Coffee tasted burnt today.',
            'Staff were rude at the counter.', 'The place was not clean today.', 'الطلب كان غلط والقهوة باردة']
        end)
    end,
    case when r.coffee <= 2 and random() < 0.6 then
      jsonb_build_object('coffee', pg_temp.pick(array['Too bitter', 'Too weak', 'Not hot enough'])) end,
    case when random() < 0.15 then pg_temp.pick(array['Iced latte, large', 'Spanish latte', 'Cappuccino, medium',
      'Americano', 'Flat white', 'Pistachio latte']) end,
    case when r.leaves_contact then pg_temp.pick(array['Rami', 'Nour', 'Karim', 'Maya', 'Hadi', 'Lea', 'Omar',
      'Sara', 'Jad', 'Rita', 'Ali', 'Yara']) end,
    case when r.leaves_contact then pg_temp.pick(array['03 ', '71 ', '76 ', '+961 3 ', '+961 70 '])
      || lpad(floor(random() * 1000000)::text, 6, '0') end,
    r.leaves_contact and r.created_at < now() - interval '3 days' and random() < 0.7
  from ready r;

  alter table public.reviews enable trigger reviews_limits;
  if has_telegram then
    alter table public.reviews enable trigger reviews_telegram_alert;
  end if;
end
$seed$;

-- What was added, per branch
select b.name as branch,
       (select count(*) from public.reviews r
         where r.branch_id = b.id and r.device_id = '00000000-0000-4000-8000-0000000000a1') as reviews,
       (select round(avg(r.overall), 2) from public.reviews r
         where r.branch_id = b.id and r.device_id = '00000000-0000-4000-8000-0000000000a1') as average_overall
from public.branches b
where b.code in ('ai-test-hamra', 'ai-test-achrafieh', 'ai-test-verdun')
order by b.name;
