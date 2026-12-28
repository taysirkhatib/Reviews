-- RATELY 009: LIVE RATINGS, EACH SHOP ON ITS OWN CHANNEL
-- A new rating shows in the shop's open dashboards at once. Before, Supabase checked every new rating against every open
-- dashboard of every shop, one after the other; now it is sent only to the shop it belongs to, however many shops there are.
-- Run after 008. One transaction: if any step fails, nothing changes. Safe to run again.
--
--   "ratings:<shop id>"      every branch of the shop: only its owner, and a custom login of every branch, can listen
--   "ratings:<branch id>"    one branch: only its manager, and a custom login of that branch, can listen
-- (src/core/reviews.js, onNewReview, listens. Without this file, or when a message is lost, the dashboard still checks
-- every minute.)
--
-- TRY IT (SQL Editor), after somebody opened a dashboard and a rating came in:
--   select topic, inserted_at from realtime.messages where topic like 'ratings:%' order by inserted_at desc limit 5;

begin;

-- ════ WHO CAN LISTEN ══════════════════════════════════════════════════════════════════════════════════
-- Supabase asks this rule when a dashboard connects, and again when its sign-in renews. Nobody can send: there is no rule
-- for that, only the trigger below does.
do $$
begin
  if to_regclass('realtime.messages') is null then
    raise exception 'Supabase Realtime is missing or too old here: switch it on or update it, then run this file again.';
  end if;
end;
$$;
drop policy if exists "shop staff hear new ratings" on realtime.messages;
create policy "shop staff hear new ratings" on realtime.messages for select to authenticated
  using (
    extension = 'broadcast'
    and (select realtime.topic()) = (select 'ratings:' || case
      when not public.can_open('overview', 'tables', 'reviews', 'followup', 'customers', 'calendar', 'branches') then null
      when public.sees_every_branch() then public.app_shop()
      when public.can_see_branch(public.app_branch()) then public.app_branch()
    end)
  );


-- ════ SENDING ═════════════════════════════════════════════════════════════════════════════════════════
-- What the screens need at once, and nothing about who the guest is: their name, phone and own boxes come with the lists.
create or replace function private.send_live_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  rating jsonb := to_jsonb(new) - array['device_id', 'shop_id', 'contact_name', 'contact_phone', 'answers', 'order_details'];
begin
  perform realtime.send(rating, 'new', 'ratings:' || new.shop_id, true);
  perform realtime.send(rating, 'new', 'ratings:' || new.branch_id, true);
  return null;
exception when others then
  raise warning 'Live rating not sent: %', sqlerrm; -- never lose a rating over a message
  return null;
end;
$$;
revoke all on function private.send_live_rating() from public, anon, authenticated;

drop trigger if exists reviews_live on public.reviews;
create trigger reviews_live after insert on public.reviews
  for each row when (current_setting('rately.restoring', true) is distinct from 'on')
  execute function private.send_live_rating();


-- ════ THE OLD WAY, SWITCHED OFF ═══════════════════════════════════════════════════════════════════════
do $$
begin
  if exists (select 1 from pg_publication_tables
             where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reviews') then
    alter publication supabase_realtime drop table public.reviews;
  end if;
end;
$$;

commit;
