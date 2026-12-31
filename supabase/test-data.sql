-- TEST DATA: adds 1000 made-up reviews to every shop, the same ones in each, to try the dashboards, Follow-up, Customers,
-- exports and super admin with a realistic amount of data. Paste this whole file into the SQL Editor and run it; the result
-- lists what each shop has. Running it again adds another 1000 to each. Only for a test project.
--
-- Every review it adds carries the same hidden device id (00000000-0000-4000-8000-000000000500), so
-- supabase/remove-test-data.sql deletes exactly these and never a real customer's. (Don't use super admin's Clear reviews
-- for that: it deletes by date, real reviews included.)
--
-- What the reviews look like:
--   * spread over the last 90 days (recent days a little busier), 7:00–22:00 Beirut time, over the shop's open branches
--   * about 70% happy (4–5 stars), 18% mixed, 12% unhappy; overall = the rounded average, like the website
--   * comments in English and Arabic: a quarter of the happy ones, most of the unhappy ones
--   * a low rating (any question 2 or under) leaves a name and phone about half the time, the others now and then: 120
--     guests who come back. Most low ones older than 3 days are already marked "contacted"
--   * the phone numbers are made up (+961 3 000 1xx): don't send messages to them
-- speed, staff and coffee are every shop's three question columns. Shops still in setup, suspended or deleted are left out.
--
-- 'rately.restoring' (migrations/007 and 009) lets old reviews in, as when a backup is restored: no hourly limits, no
-- Telegram alerts and no live updates, for this block only. If anything fails, nothing is added.

do $seed$
begin
perform set_config('rately.restoring', 'on', true);

with moods as materialized (
  select n, random() as mood, random() as say, random() as leave, random() as done, random() as why, random() as kind,
         (date_trunc('day', now() at time zone 'Asia/Beirut') - floor(power(random(), 1.3) * 90) * interval '1 day'
            + interval '7 hours' + random() * interval '15 hours') at time zone 'Asia/Beirut' as at,
         random() as a, random() as b, random() as c, floor(random() * 120)::int as guest, floor(random() * 1000)::int as pick
  from generate_series(1, 1000) n
),
stars as materialized (
  select m.*, case when at > now() - interval '1 hour' then at - interval '1 day' else at end as created_at,
         case when mood < 0.70 then 4 + (a < 0.65)::int when mood < 0.88 then 2 + floor(a * 4)::int else 1 + floor(a * 3)::int end as speed,
         case when mood < 0.70 then 4 + (b < 0.70)::int when mood < 0.88 then 2 + floor(b * 4)::int else 1 + floor(b * 3)::int end as staff,
         case when mood < 0.70 then 4 + (c < 0.75)::int when mood < 0.88 then 2 + floor(c * 4)::int else 1 + floor(c * 3)::int end as coffee
  from moods m
),
r as materialized (
  select s.*, least(speed, staff, coffee) <= 2 as low,
         leave < case when least(speed, staff, coffee) <= 2 then 0.5 else 0.12 end as leaves_contact,
         say < case when mood < 0.70 then 0.25 when mood < 0.88 then 0.45 else 0.75 end as leaves_comment,
         case when mood < 0.70 then array['Great quality and super quick, thank you!', 'Best place in town.',
             'Lovely staff as always ♡', 'Perfect, as every time.', 'Fast and friendly, see you tomorrow!',
             'Everything was fresh.', 'خدمة رائعة وجودة ممتازة', 'خدمة سريعة وموظفين لطفاء']
           when mood < 0.88 then array['Good, but the line was long.', 'My order was a bit cold today.',
             'Friendly staff, a bit slow this time.', 'Good, but something was missing from my order.',
             'الطعم طيب بس الانتظار كان طويل']
           else array['Waited almost 15 minutes.', 'Wrong order and nobody apologised.', 'It wasn''t fresh today.',
             'Staff were rude.', 'Too slow, I was late for work.', 'الطلب كان غلط وبارد'] end as comments
  from stars s
),
shops as (
  select shop_id, array_agg(id order by created_at, id) as ids
  from public.branches where active and shop_id in (select id from public.shops where status = 'active')
  group by shop_id
)
insert into public.reviews
  (created_at, branch_id, shop_id, device_id, speed, staff, coffee, overall, comment, reasons, order_type,
   contact_name, contact_phone, contacted)
select
  r.created_at, s.ids[1 + r.n % array_length(s.ids, 1)], s.shop_id, '00000000-0000-4000-8000-000000000500',
  r.speed, r.staff, r.coffee, round((r.speed + r.staff + r.coffee) / 3.0)::int,
  case when r.leaves_comment then r.comments[1 + r.pick % array_length(r.comments, 1)] end,
  case when r.coffee <= 2 and r.why < 0.6 then
    jsonb_build_object('coffee', (array['Not fresh', 'Not hot enough', 'Taste was off'])[1 + r.pick % 3]) end,
  case when r.kind < 0.55 then 'inhouse' when r.kind < 0.85 then 'pickup' else 'delivery' end,
  case when r.leaves_contact then (array['Rami', 'Nour', 'Karim', 'Maya', 'Hadi', 'Lea', 'Omar', 'Sara', 'Jad', 'Rita',
    'Ali', 'Yara'])[1 + r.guest % 12] end,
  case when r.leaves_contact then '+961 3 000 ' || (100 + r.guest) end,
  r.low and r.leaves_contact and r.created_at < now() - interval '3 days' and r.done < 0.7
from r, shops s;

perform set_config('rately.restoring', '', true);
end
$seed$;

-- What each shop has now (all test reviews so far). Not here: a shop that isn't active, or has no open branch
select s.name as shop,
       count(*) as test_reviews,
       count(distinct r.branch_id) as branches,
       round(avg(r.overall), 2) as average_overall,
       count(*) filter (where r.contact_phone is not null) as left_a_phone,
       count(*) filter (where r.contacted) as contacted,
       min(r.created_at)::date as first_day,
       max(r.created_at)::date as last_day
from public.reviews r
join public.shops s on s.id = r.shop_id
where r.device_id = '00000000-0000-4000-8000-000000000500'
group by s.name
order by s.name;
