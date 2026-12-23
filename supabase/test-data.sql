-- TEST DATA: adds 10000 made-up reviews, to try the dashboard, Follow-up, exports and Settings with a realistic
-- amount of data. Paste this whole file into the SQL Editor and run it; the result lists what was added per
-- branch. Running it again adds another 10000.
--
-- Every review it adds carries the same hidden device id (00000000-0000-4000-8000-000000000500), so
-- supabase/remove-test-data.sql deletes exactly these and never a real customer's. (Don't use Settings >
-- Clear Data for that: it deletes by date, real reviews included.)
--
-- What the reviews look like:
--   * spread over the last 90 days (recent days a little busier), at opening hours 7:00–22:00 Beirut time,
--     over every open branch of one shop (blend; another shop: its address name on the ✏️ line below)
--   * about 70% happy (4–5 stars), 18% mixed, 12% unhappy; overall = the rounded average, like the website
--   * comments in English and Arabic: a quarter of the happy ones, most of the unhappy ones
--   * a low rating (any question 2 or under) leaves a name and phone about half the time; most of those
--     older than 3 days are already marked "contacted"
-- speed, staff and coffee are every shop's three question columns.
--
-- The rating limits (3 per phone per hour, 100 per branch per hour) would refuse 10000 reviews at once,
-- so they are switched off while the reviews are added and back on at the end. It all runs as one block: if
-- anything fails, nothing is added and the limits stay on. A customer sending a rating at that moment just
-- waits a moment.

do $seed$
declare
  shop uuid := (select id from public.shops where slug = 'blend');  -- ✏️ the shop's address name
begin
if shop is null then
  raise exception 'No shop with that address name.';
end if;
alter table public.reviews disable trigger reviews_limits;

-- one item from a list, at random
create or replace function pg_temp.pick(items text[]) returns text language sql volatile as
  $f$ select items[1 + floor(random() * array_length(items, 1))::int] $f$;

with open_branches as (
  select array_agg(id) as ids from public.branches where active and shop_id = shop
),
times as materialized (
  select (date_trunc('day', now() at time zone 'Asia/Beirut')
            - floor(power(random(), 1.3) * 90) * interval '1 day'
            + interval '7 hours' + random() * interval '15 hours') at time zone 'Asia/Beirut' as at,
         random() as mood
  from generate_series(1, 10000)
),
moods as materialized (
  select case when at > now() - interval '1 hour' then at - interval '1 day' else at end as created_at,
         case when mood < 0.70 then 'happy' when mood < 0.88 then 'mixed' else 'unhappy' end as mood
  from times
),
stars as materialized (
  select created_at, mood,
         case mood when 'happy' then 4 + (random() < 0.65)::int when 'mixed' then 2 + floor(random() * 4)::int
                   else 1 + floor(random() * 3)::int end as speed,
         case mood when 'happy' then 4 + (random() < 0.70)::int when 'mixed' then 2 + floor(random() * 4)::int
                   else 1 + floor(random() * 3)::int end as staff,
         case mood when 'happy' then 4 + (random() < 0.75)::int when 'mixed' then 2 + floor(random() * 4)::int
                   else 1 + floor(random() * 3)::int end as coffee
  from moods
),
reviews as materialized (
  select *,
         least(speed, staff, coffee) <= 2 and random() < 0.5 as leaves_contact,
         random() < case mood when 'happy' then 0.25 when 'mixed' then 0.45 else 0.75 end as leaves_comment
  from stars
)
insert into public.reviews
  (created_at, branch_id, shop_id, device_id, speed, staff, coffee, overall, comment, reasons, order_details,
   contact_name, contact_phone, contacted)
select
  r.created_at,
  b.ids[1 + floor(random() * array_length(b.ids, 1))::int],
  shop,
  '00000000-0000-4000-8000-000000000500',
  r.speed, r.staff, r.coffee,
  round((r.speed + r.staff + r.coffee) / 3.0)::int,
  case when r.leaves_comment then pg_temp.pick(case r.mood
    when 'happy' then array['Great coffee and super quick, thank you!', 'Best drive-thru in town.',
      'Lovely staff as always ♡', 'Perfect latte this morning.', 'Fast and friendly, see you tomorrow!',
      'The iced Spanish latte is amazing.', 'قهوة رائعة وخدمة ممتازة', 'خدمة سريعة وموظفين لطفاء']
    when 'mixed' then array['Coffee was good but the line was long.', 'Latte was a bit cold today.',
      'Friendly staff, a bit slow this morning.', 'Good, but my order was missing the sugar.',
      'القهوة طيبة بس الانتظار كان طويل']
    else array['Waited almost 15 minutes in the queue.', 'Wrong order and nobody apologised.',
      'Coffee tasted burnt today.', 'Staff were rude at the window.', 'Too slow, I was late for work.',
      'الطلب كان غلط والقهوة باردة']
  end) end,
  case when r.coffee <= 2 and random() < 0.6 then
    jsonb_build_object('coffee', pg_temp.pick(array['Too bitter', 'Too weak', 'Not hot enough'])) end,
  case when r.coffee <= 2 and random() < 0.4 then pg_temp.pick(array['Iced latte, large', 'Spanish latte',
    'Cappuccino, medium', 'Americano', 'Flat white', 'Iced mocha, small']) end,
  case when r.leaves_contact then pg_temp.pick(array['Rami', 'Nour', 'Karim', 'Maya', 'Hadi', 'Lea', 'Omar',
    'Sara', 'Jad', 'Rita', 'Ali', 'Yara']) end,
  case when r.leaves_contact then pg_temp.pick(array['03 ', '71 ', '76 ', '+961 3 ', '+961 70 '])
    || lpad(floor(random() * 1000000)::text, 6, '0') end,
  r.leaves_contact and r.created_at < now() - interval '3 days' and random() < 0.7
from reviews r, open_branches b;

alter table public.reviews enable trigger reviews_limits;
end
$seed$;

-- What was added (all test reviews so far), per branch
select b.name as branch,
       count(*) as test_reviews,
       round(avg(r.overall), 2) as average_overall,
       count(*) filter (where r.contact_phone is not null) as left_a_phone,
       count(*) filter (where r.contacted) as contacted,
       min(r.created_at)::date as first_day,
       max(r.created_at)::date as last_day
from public.reviews r
join public.branches b on b.id = r.branch_id
where r.device_id = '00000000-0000-4000-8000-000000000500'
group by b.name
order by b.name;
