-- RATELY 007: BACKUPS, FAILURES AND HEALTH
-- Run after 006. One transaction: if any step fails, nothing changes. Safe to run again.
--
--   backups     every night a copy of each shop (its details, branches, settings, alerts and logins), kept 14 nights.
--               With what was deleted meanwhile (private.removed, 005) one shop can go back to a night, the others
--               aren't touched. (These copies are inside the database: the copies of the whole database are Supabase's.)
--   erasing     a shop deleted 30 days ago is erased for good
--   answers     every 5 minutes: did Telegram and the AI function take what they were sent? What didn't work is sent
--               again, and what can't work is shown as a failure until it does
--   health, database   what the pages System health and Database & storage show

begin;

-- ════ BACKUPS ═════════════════════════════════════════════════════════════════════════════════════════
--   kind   night | hand (Back up now) | before (one shop, just before it was restored). One backup = the rows with the
--          same time.
--   data   { shop, branches, settings { key: value }, alerts, logins [{ id, email, hash, meta, created_at }] }
create table if not exists private.copies (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('night', 'hand', 'before')),
  shop_id uuid not null,
  data jsonb not null
);
create index if not exists copies_shop_idx on private.copies (shop_id, at desc);
create index if not exists copies_at_idx on private.copies (at desc);
-- how big the database was each night, for its chart
create table if not exists private.sizes (
  day date primary key,
  bytes bigint not null
);

-- copies one shop, or every shop that went live. → how big the copy is
create or replace function private.copy_shops(kind text, only_shop uuid default null) returns bigint
language sql security definer set search_path = '' as $$
  with made as (
    insert into private.copies (kind, shop_id, data)
    select copy_shops.kind, s.id, jsonb_build_object(
      'shop', to_jsonb(s),
      'branches', (select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at), '[]') from public.branches b where b.shop_id = s.id),
      'settings', (select coalesce(jsonb_object_agg(st.key, st.value), '{}') from public.site_settings st where st.shop_id = s.id),
      'alerts', (select to_jsonb(t) - 'link_code' - 'code_expires' from private.telegram_shops t where t.shop_id = s.id),
      'telegram', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from private.telegram_branches t join public.branches b on b.id = t.branch_id where b.shop_id = s.id),
      'logins', (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'hash', u.encrypted_password, 'meta', u.raw_app_meta_data, 'created_at', u.created_at) order by u.created_at), '[]')
                 from auth.users u where u.raw_app_meta_data ->> 'shop_id' = s.id::text and u.raw_app_meta_data ->> 'role' in ('owner', 'branch', 'custom')))
    from public.shops s where s.status in ('active', 'suspended') and (only_shop is null or s.id = only_shop)
    returning data)
  select coalesce(sum(pg_column_size(data)), 0) from made
$$;

create or replace function public.superadmin_back_up() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need();
  perform private.note('data', null, 'Made a backup', replace(pg_size_pretty(private.copy_shops('hand')), 'kB', 'KB'));
end;
$$;
-- [{ at, kind, size, shops: [ids] }], the newest first
create or replace function public.superadmin_backups() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('view');
  return (select coalesce(jsonb_agg(to_jsonb(b) order by b.at desc), '[]')
    from (select c.at, c.kind, sum(pg_column_size(c.data)) as size, jsonb_agg(c.shop_id) as shops from private.copies c group by c.at, c.kind) b);
end;
$$;

-- while a shop is restored its reviews come back as they were: not counted against the hourly limits, no new alerts
drop trigger if exists reviews_limits on public.reviews;
create trigger reviews_limits before insert on public.reviews
  for each row when (current_setting('rately.restoring', true) is distinct from 'on') execute function public.check_review_limits();
drop trigger if exists reviews_telegram_alert on public.reviews;
create trigger reviews_telegram_alert after insert on public.reviews
  for each row when (current_setting('rately.restoring', true) is distinct from 'on') execute function private.telegram_alert_on_review();

-- Restores one shop from a backup, after copying it as it is now. typed: its name.
--   either way     the reviews, AI reports and branches that were deleted since come back
--   everything     also its details, branches' names, settings, questions and alerts go back to how they were. What was
--                  added since stays; so do its payments and whether it is active or suspended.
-- Its logins: the server function admin-accounts does them next, from logins_in_copy() below.
-- → { reviews, branches }: how many came back
create or replace function public.superadmin_restore(shop uuid, copy timestamptz, everything boolean, typed text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
  c jsonb;
  old public.shops;
  q text;
  first_gone timestamptz; -- when a question was deleted after the backup: the ratings from then on aren't of the same question
  last_gone timestamptz;
  came_back jsonb := '{}'; -- { q4: first_gone }: the questions that come back, to give them their ratings
  right_time jsonb := '{}'; -- { q4: [from, to], q5: … }: only a review deleted between these has ratings of the question the shop will have
  has_question boolean;
  n_branches int;
  n_reviews int;
begin
  perform private.need();
  s := private.the_shop(shop);
  if btrim(typed) is distinct from s.name then
    raise exception 'Type the shop''s name to restore it.';
  end if;
  select v.data into c from private.copies v where v.shop_id = shop and v.at = copy;
  if c is null then
    raise exception 'This backup is no longer kept.';
  end if;
  perform private.copy_shops('before', shop);
  perform set_config('rately.quiet', 'on', true), set_config('rately.restoring', 'on', true);

  -- branches (one whose link name was given to a new branch meanwhile gets another)
  insert into public.branches (id, shop_id, code, name, active, created_at)
  select b.id, shop, b.code || case when exists (select 1 from public.branches v where v.shop_id = shop and v.code = b.code) then '-old' else '' end, b.name, b.active, b.created_at
  from jsonb_populate_recordset(null::public.branches, c -> 'branches') b
  where not exists (select 1 from public.branches v where v.id = b.id);
  get diagnostics n_branches = row_count;
  -- and who got their alerts
  insert into private.telegram_branches as v (branch_id, user_id, chat_id)
  select t.branch_id, t.user_id, t.chat_id from jsonb_populate_recordset(null::private.telegram_branches, coalesce(c -> 'telegram', '[]')) t
  join public.branches b on b.id = t.branch_id and b.shop_id = shop
  on conflict (branch_id) do update set user_id = excluded.user_id, chat_id = excluded.chat_id where everything;

  if everything then
    old := jsonb_populate_record(null::public.shops, c -> 'shop');
    update public.shops set name = old.name, business_type = old.business_type, country_code = old.country_code, time_zone = old.time_zone, owner_name = old.owner_name,
      owner_phone = old.owner_phone, speaks = old.speaks, notes = old.notes, price = old.price, period = old.period
    where id = shop;
    update public.branches v set name = b.name, active = b.active
    from jsonb_populate_recordset(null::public.branches, c -> 'branches') b where v.id = b.id;
    update private.telegram_shops t set enabled = o.enabled, max_stars = o.max_stars, chat_title = case when t.chat_id is null then o.chat_title else t.chat_title end, chat_id = coalesce(t.chat_id, o.chat_id)
    from jsonb_populate_record(null::private.telegram_shops, c -> 'alerts') o where t.shop_id = shop and o.shop_id = shop;
  end if;

  -- the added questions (q4, q5): a rating only ever goes back to the question it was given for
  foreach q in array array['q4', 'q5'] loop
    select min(r.at), max(r.at) into first_gone, last_gone from private.removed r where r.shop_id = shop and r.kind = 'rating' and r.data ->> 'question' = q and r.at >= copy;
    has_question := jsonb_path_exists(case when everything then coalesce(c -> 'settings' -> 'questions', '[]') else coalesce((select st.value from public.site_settings st where st.shop_id = superadmin_restore.shop and st.key = 'questions'), '[]') end,
      '$[*] ? (@.key == $q)', jsonb_build_object('q', q));
    right_time := right_time || jsonb_build_object(q, case when not has_question then null
      when everything then jsonb_build_array('-infinity', coalesce(first_gone, 'infinity')) else jsonb_build_array(coalesce(last_gone, '-infinity'), 'infinity') end);
    if everything and (first_gone is not null or not has_question) then
      perform private.erase_question(shop, q);
    end if;
    if everything and first_gone is not null and has_question then
      came_back := came_back || jsonb_build_object(q, first_gone);
    end if;
  end loop;

  if everything then
    delete from public.site_settings st where st.shop_id = superadmin_restore.shop and not (c -> 'settings') ? st.key;
    insert into public.site_settings (shop_id, key, value) select superadmin_restore.shop, e.key, e.value from jsonb_each(c -> 'settings') e
    on conflict (shop_id, key) do update set value = excluded.value;
  end if;

  -- what was deleted since (not the reviews of a branch that isn't there any more)
  with back as (
    delete from private.removed r where r.shop_id = superadmin_restore.shop and r.kind = 'review' and r.at >= copy
      and exists (select 1 from public.branches b where b.id = (r.data ->> 'branch_id')::uuid)
    returning r.at, r.data
  )
  insert into public.reviews
  select v.* from back
  cross join lateral (select array(select k.q from unnest(array['q4', 'q5']) k(q) where jsonb_typeof(right_time -> k.q) is distinct from 'array'
    or back.at not between (right_time -> k.q ->> 0)::timestamptz and (right_time -> k.q ->> 1)::timestamptz) as cut) x
  cross join lateral jsonb_populate_record(null::public.reviews, back.data - x.cut
    || jsonb_build_object('reasons', case when jsonb_typeof(back.data -> 'reasons') = 'object' then nullif((back.data -> 'reasons') - x.cut, '{}') end)) v
  on conflict do nothing;
  get diagnostics n_reviews = row_count;
  for q, first_gone in select e.key, e.value::timestamptz from jsonb_each_text(came_back) e loop
    execute format('update public.reviews v set %1$I = (r.data ->> ''stars'')::int,
        reasons = case when jsonb_typeof(r.data -> ''reason'') = ''string'' then coalesce(v.reasons, ''{}'') || jsonb_build_object(%1$L, r.data -> ''reason'') else v.reasons end
      from private.removed r where r.shop_id = $1 and r.kind = ''rating'' and r.at = $2 and r.data ->> ''question'' = %1$L and r.data ? ''id''
        and v.id = (r.data ->> ''id'')::uuid and v.shop_id = $1', q) using shop, first_gone;
  end loop;
  with back as (
    delete from private.removed r where r.shop_id = superadmin_restore.shop and r.kind = 'report' and r.at >= copy
      and (r.data ->> 'branch_id' is null or exists (select 1 from public.branches b where b.id = (r.data ->> 'branch_id')::uuid))
    returning r.data
  )
  insert into public.ai_reports select v.* from back cross join lateral jsonb_populate_record(null::public.ai_reports, back.data) v
  on conflict do nothing;

  perform private.note('data', shop, 'Restored from a backup', concat_ws(', ', to_char(copy at time zone s.time_zone, 'FMDD Mon YYYY, HH24:MI'),
    case when everything then 'everything as it was' else 'only what was missing' end,
    case when n_reviews > 0 then n_reviews || case n_reviews when 1 then ' review' else ' reviews' end || ' back' end));
  return jsonb_build_object('reviews', n_reviews, 'branches', n_branches);
end;
$$;

-- for the server function, after a restore: the logins of the backup to make again, with the password they had
-- (missing), and with everything also the ones whose email or role was changed. Not an email used elsewhere
-- now, nor a manager whose branch isn't there. → [{ id, email, hash, meta, missing }]
create or replace function public.logins_in_copy(shop uuid, copy timestamptz, everything boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(l.v - 'created_at' || jsonb_build_object('missing', u.id is null)), '[]')
  from private.copies c
  cross join lateral jsonb_array_elements(c.data -> 'logins') l(v)
  left join auth.users u on u.id = (l.v ->> 'id')::uuid
  where c.shop_id = shop and c.at = copy
    and (u.id is null or (everything and u.raw_app_meta_data ->> 'shop_id' = shop::text
      and (u.email, u.raw_app_meta_data ->> 'role', u.raw_app_meta_data ->> 'branch_id', u.raw_app_meta_data ->> 'title', u.raw_app_meta_data ->> 'pages')
        is distinct from (l.v ->> 'email', l.v -> 'meta' ->> 'role', l.v -> 'meta' ->> 'branch_id', l.v -> 'meta' ->> 'title', l.v -> 'meta' ->> 'pages')))
    and not exists (select 1 from auth.users o where lower(o.email) = lower(l.v ->> 'email') and o.id <> (l.v ->> 'id')::uuid)
    and (l.v -> 'meta' ->> 'role' = 'owner' or (l.v -> 'meta' ->> 'role' = 'custom' and l.v -> 'meta' ->> 'branch_id' is null) or exists (select 1 from public.branches b where b.shop_id = shop and b.id::text = l.v -> 'meta' ->> 'branch_id'))
$$;
revoke all on function public.logins_in_copy(uuid, timestamptz, boolean) from public, anon, authenticated;
grant execute on function public.logins_in_copy(uuid, timestamptz, boolean) to service_role;


-- ════ EVERY NIGHT ═════════════════════════════════════════════════════════════════════════════════════
-- the backup, and what has been kept long enough: backups and deleted rows 14 days, answers 30 days, the log 2 years
create or replace function private.nightly_backup() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.copy_shops('night');
  delete from private.copies where at < now() - interval '13 days 12 hours'; -- (tonight's is the 14th)
  delete from private.removed where at < now() - interval '14 days';
  delete from private.calls where at < now() - interval '30 days';
  delete from private.failures where at < now() - interval '60 days';
  delete from private.activity where at < now() - interval '2 years';
  delete from private.admin_tries where at < now() - interval '1 day';
  delete from private.admin_sessions a where not exists (select 1 from auth.sessions s where s.id = a.id);
  insert into private.sizes (day, bytes) values (current_date, pg_database_size(current_database()))
  on conflict (day) do update set bytes = excluded.bytes;
  if to_regclass('cron.job_run_details') is not null then
    execute 'delete from cron.job_run_details where end_time < now() - interval ''14 days''';
  end if;
end;
$$;

-- a shop deleted 30 days ago: its reviews, settings, reports, logins and backups. Only its payments stay, with its name.
create or replace function private.erase_shops() returns int
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops;
  n int := 0;
begin
  perform set_config('rately.for_good', 'on', true);
  for s in select * from public.shops where status = 'deleted' and deleted_at < now() - interval '30 days' loop
    update public.shop_payments set shop_name = s.name where shop_id = s.id;
    delete from auth.users u where u.raw_app_meta_data ->> 'shop_id' = s.id::text and u.raw_app_meta_data ->> 'role' in ('owner', 'branch', 'custom');
    delete from public.reviews where shop_id = s.id;
    delete from public.shops where id = s.id;
    delete from private.copies where shop_id = s.id;
    delete from private.removed where shop_id = s.id;
    delete from private.failures where shop_id = s.id;
    perform private.note('shop', null, 'Erased a deleted shop', s.name, by => null);
    n := n + 1;
  end loop;
  return n;
end;
$$;


-- ════ WHAT FAILED ═════════════════════════════════════════════════════════════════════════════════════
--   key         what it is about: one open failure each ("alerts/<shop>", "report/<shop>/<kind>/<branch>/<day>", …)
--   solved_at   when it worked again, and how
create table if not exists private.failures (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  key text not null,
  type text not null check (type in ('ai', 'alert')),
  shop_id uuid,
  what text not null,
  why text not null default '',
  solved_at timestamptz,
  how text
);
create unique index if not exists failures_open_idx on private.failures (key) where solved_at is null;

-- a failure, the first time also as a line in the log
create or replace function private.failed(the_key text, kind text, the_shop uuid, what text, why text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update private.failures f set why = failed.why where f.key = the_key and f.solved_at is null;
  if not found then
    insert into private.failures (key, type, shop_id, what, why) values (the_key, kind, the_shop, failed.what, failed.why) on conflict do nothing;
    perform private.note(kind, the_shop, failed.what, failed.why, by => null);
  end if;
end;
$$;
create or replace function private.solved(the_key text) returns void
language sql security definer set search_path = '' as $$
  update private.failures f set solved_at = now(), how = 'Solved ' || case
      when m.n < 2 then 'at once' when m.n < 90 then m.n || ' minutes later' when m.n < 2880 then round(m.n / 60) || ' hours later' else round(m.n / 1440) || ' days later' end
  from (select v.id, round(extract(epoch from now() - v.at) / 60) as n from private.failures v where v.key = the_key and v.solved_at is null) m
  where f.id = m.id
$$;

-- the server function's last step when it wrote a shop's reports (started: when it began): the lines in the log, and
-- which failed or work now
create or replace function public.ai_reports_done(shop uuid, started timestamptz, by uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r record;
begin
  select count(*) filter (where a.report is not null) as n, coalesce(sum(private.ai_cost(a.model, a.usage)), 0) as cost, min(a.kind) as kind into r
  from public.ai_reports a where a.shop_id = shop and a.created_at >= started;
  if r.n > 0 then
    perform private.note('ai', shop, 'Wrote ' || r.n || case r.n when 1 then ' AI report' else ' AI reports' end,
      initcap(r.kind) || case when r.cost >= 0.005 then ', $' || to_char(r.cost, 'FM999990.00') else '' end, by => ai_reports_done.by);
  end if;
  for r in
    select a.report is not null as written, a.error, coalesce(b.name, 'Whole shop') as name, concat_ws('/', 'report', shop, a.kind, coalesce(a.branch_id::text, 'all'), a.period_start) as key
    from public.ai_reports a left join public.branches b on b.id = a.branch_id where a.shop_id = shop and a.created_at >= started
  loop
    if r.written then
      perform private.solved(r.key);
    else
      perform private.failed(r.key, 'ai', shop, 'An AI report failed', r.name || ', ' || r.error);
    end if;
  end loop;
end;
$$;
revoke all on function public.ai_reports_done(uuid, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.ai_reports_done(uuid, timestamptz, uuid) to service_role;


-- ════ ANSWERS ═════════════════════════════════════════════════════════════════════════════════════════
-- a call that didn't work, once more
create or replace function private.call_again(c private.calls) returns void
language plpgsql security definer set search_path = '' as $$
declare
  asked bigint;
begin
  if c.service = 'ai' then
    asked := private.ask_for_reports(c.shop_id, c.what);
  else
    select private.telegram_alert(r, c.chat) into asked
    from public.reviews r where r.id = c.review_id and c.chat in (select private.alert_chats(r.shop_id, r.branch_id));
  end if;
  update private.calls set request = asked, sent_at = now(), tries = c.tries + 1, state = case when asked is null then 'refused' else 'waiting' end,
    why = case when asked is null then 'Not sent again: the review or the chat is gone' else c.why end where id = c.id;
end;
$$;
-- a chat takes a shop's alerts: again, or as a new one. The ones it missed (7 days, at most 20) are sent now.
drop function if exists private.alerts_work(uuid);
create or replace function private.alerts_work(the_shop uuid, the_chat text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c private.calls;
begin
  delete from private.telegram_trouble t where t.shop_id = the_shop and t.chat = the_chat;
  if not found then return; end if;
  perform private.solved('alerts/' || the_shop || '/' || the_chat);
  for c in select v.* from private.calls v join public.reviews r on r.id = v.review_id
           where v.shop_id = the_shop and v.chat = the_chat and v.what = 'alert' and v.state = 'refused' and v.at > now() - interval '7 days' order by v.id desc limit 20 loop
    perform private.call_again(c);
  end loop;
end;
$$;
-- a chat was changed for another, or taken away (new_chat null): what the old one missed goes to the new one, and its
-- trouble is over
create or replace function private.chat_moved(the_shop uuid, old_chat text, new_chat text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if old_chat is null or old_chat = new_chat then return; end if;
  if new_chat is not null and exists (select 1 from private.telegram_trouble t where t.shop_id = the_shop and t.chat = old_chat) then
    update private.calls c set chat = new_chat where c.shop_id = the_shop and c.chat = old_chat and c.what = 'alert' and c.state = 'refused';
    insert into private.telegram_trouble (shop_id, chat) values (the_shop, new_chat) on conflict do nothing;
    perform private.alerts_work(the_shop, new_chat);
  end if;
  -- (another branch may still use the old one)
  if old_chat not in (select private.alert_chats(the_shop, null, true)) then
    delete from private.telegram_trouble t where t.shop_id = the_shop and t.chat = old_chat;
    perform private.solved('alerts/' || the_shop || '/' || old_chat);
  end if;
end;
$$;
-- what a chat is called: the group's name, or the branches it belongs to
create or replace function private.chat_name(the_shop uuid, the_chat text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select coalesce(t.chat_title, 'The group') from private.telegram_shops t where t.shop_id = the_shop and t.chat_id = the_chat),
    (select string_agg(b.name || case the_chat when t.user_id then ', user' else ', chat' end, ', ' order by b.is_default desc, b.created_at)
     from private.telegram_branches t join public.branches b on b.id = t.branch_id where b.shop_id = the_shop and the_chat in (t.user_id, t.chat_id)))
$$;

-- Reads the answer of one call, and does what follows from it. → waiting | arrived | refused
create or replace function private.read_answer(call bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare
  c private.calls;
  a net._http_response%rowtype;
  answer jsonb := '{}';
  said text;
  moved text;
begin
  select * into c from private.calls v where v.id = call for update skip locked;
  if c.id is null then return 'waiting'; end if;
  if c.state <> 'waiting' then return c.state; end if;
  select * into a from net._http_response h where h.id = c.request limit 1;
  if a.id is null and c.sent_at > now() - interval '15 minutes' then
    return 'waiting';
  end if;

  if a.status_code between 200 and 299 then
    update private.calls set state = 'arrived', why = '', ms = greatest(0, extract(epoch from a.created - c.sent_at) * 1000) where id = c.id;
    if c.service = 'ai' then
      perform private.solved(concat_ws('/', 'reports', c.shop_id, c.what));
    elsif c.chat is not null then
      perform private.alerts_work(c.shop_id, c.chat);
    end if;
    return 'arrived';
  end if;

  begin
    answer := a.content::jsonb;
  exception when others then
    null; -- (no answer, or not from the service itself)
  end;
  moved := answer -> 'parameters' ->> 'migrate_to_chat_id';
  if c.what = 'alert' and moved ~ '^-?[0-9]{5,20}$' then
    -- the group became a "supergroup": Telegram gives it another number
    update private.telegram_shops t set chat_id = moved where t.shop_id = c.shop_id and t.chat_id = c.chat;
    update private.telegram_branches t set chat_id = moved from public.branches b where b.id = t.branch_id and b.shop_id = c.shop_id and t.chat_id = c.chat;
    update private.calls v set chat = moved where v.shop_id = c.shop_id and v.chat = c.chat;
    c.chat := moved;
    perform private.call_again(c);
    return 'waiting';
  end if;
  if c.what in ('alert', 'weekly', 'monthly') and (a.status_code is null or a.status_code = 429 or a.status_code >= 500)
     and c.tries < (case c.service when 'ai' then 6 else 30 end) then
    perform private.call_again(c); -- busy, or no answer: again every 5 minutes
    return 'waiting';
  end if;

  said := coalesce(answer ->> 'description', answer ->> 'error', answer ->> 'message', '');
  said := case
    when c.service = 'ai' then case when a.status_code = 404 then 'The server function ai-report isn''t there' when a.status_code is null then 'The server function didn''t answer' else concat_ws(' ', 'The server function answered', a.status_code, left(said, 100)) end
    when c.chat !~ '^-' and said ~* 'chat not found|initiate conversation|blocked|deactivated' then 'This person has to press Start in the bot first'
    when said ~* 'kicked|not a member|blocked|deactivated' then 'The bot isn''t in the group any more'
    when said ~* 'chat not found' then 'The group can''t be found: is the bot in it?'
    when said ~* 'not enough rights|write_forbidden|have no rights' then 'The bot may not write in the group'
    when a.status_code in (401, 404) then 'The bot''s key doesn''t work any more'
    when a.status_code is null or a.status_code >= 500 then 'Telegram didn''t answer'
    else 'Telegram said: ' || left(said, 100) end;
  update private.calls set state = 'refused', why = said where id = c.id;
  if c.service = 'ai' then
    perform private.failed(concat_ws('/', 'reports', c.shop_id, c.what), 'ai', c.shop_id, 'The ' || c.what || ' AI reports weren''t written', said);
  elsif c.chat in (select private.alert_chats(c.shop_id, null, true)) then
    insert into private.telegram_trouble as t (shop_id, chat, why) values (c.shop_id, c.chat, said) on conflict (shop_id, chat) do update set why = excluded.why;
    perform private.failed('alerts/' || c.shop_id || '/' || c.chat, 'alert', c.shop_id, 'Telegram refused an alert', private.chat_name(c.shop_id, c.chat) || ': ' || said);
  end if;
  return 'refused';
end;
$$;
-- all of them, every 5 minutes
create or replace function private.read_answers() returns void
language plpgsql security definer set search_path = '' as $$
declare
  call bigint;
begin
  for call in select c.id from private.calls c where c.state = 'waiting' order by c.id limit 500 loop
    begin
      perform private.read_answer(call);
    exception when others then
      raise warning 'Answer % not read: %', call, sqlerrm; -- the others still are
    end;
  end loop;
end;
$$;


-- ════ A SHOP'S TELEGRAM ALERTS ════════════════════════════════════════════════════════════════════════
-- Reads them; turn_on, stars and new_code change them (full control). new_code: the code that links a group, by sending
-- "/link CODE" there: once, within 24 hours.
-- → { bot, connected, on, stars, group, linked_at, trouble, why, last { at, state }, code, code_expires,
--     branches { its id: { user, chat, user_why, chat_why } } }: who gets the ones of one branch only, and why it doesn't work
create or replace function public.superadmin_alerts(shop uuid, turn_on boolean default null, stars int default null, new_code boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t private.telegram_shops;
  level text;
begin
  if turn_on is null and stars is null and not new_code then
    level := private.need('view');
  else
    level := private.need();
    perform private.the_shop(shop);
    insert into private.telegram_shops (shop_id, enabled) values (shop, false) on conflict (shop_id) do nothing;
    select * into t from private.telegram_shops v where v.shop_id = shop for update;
    if stars not between 1 and 5 then
      raise exception 'Stars must be 1 to 5.';
    end if;
    if turn_on and not exists (select private.alert_chats(shop, null, true)) then
      raise exception 'Link a group first, or fill in a branch''s Telegram.';
    end if;
    if turn_on <> t.enabled then
      perform private.note('setting', shop, 'Turned Telegram alerts ' || case when turn_on then 'on' else 'off' end, case when turn_on then 'Off → On' else 'On → Off' end);
    end if;
    if stars <> t.max_stars then
      perform private.note('setting', shop, 'Changed when an alert is sent', t.max_stars || ' ★ → ' || stars || ' ★ or less');
    end if;
    update private.telegram_shops v set enabled = coalesce(turn_on, v.enabled), max_stars = coalesce(stars, v.max_stars),
      link_code = case when new_code then upper(private.random_letters(4) || '-' || private.random_letters(4)) else v.link_code end,
      code_expires = case when new_code then now() + interval '24 hours' else v.code_expires end
    where v.shop_id = shop;
  end if;
  select * into t from private.telegram_shops v where v.shop_id = shop;
  return jsonb_build_object('bot', (select b.bot_username from private.telegram_bot b where b.bot_token is not null), 'connected', (select b.webhook_url is not null from private.telegram_bot b),
    'on', coalesce(t.enabled, false) and exists (select private.alert_chats(shop, null, true)), 'stars', coalesce(t.max_stars, 2), 'group', case when t.chat_id is not null then coalesce(t.chat_title, 'A Telegram chat') end, 'linked_at', t.linked_at,
    'trouble', (select min(x.at) from private.telegram_trouble x where x.shop_id = shop), 'why', (select x.why from private.telegram_trouble x where x.shop_id = shop and x.chat = t.chat_id),
    'branches', (select coalesce(jsonb_object_agg(b.id, jsonb_build_object(
        'user', case when level = 'full' then v.user_id else '•••' || right(v.user_id, 3) end, 'chat', case when level = 'full' then v.chat_id else '•••' || right(v.chat_id, 3) end,
        'user_why', (select x.why from private.telegram_trouble x where x.shop_id = shop and x.chat = v.user_id), 'chat_why', (select x.why from private.telegram_trouble x where x.shop_id = shop and x.chat = v.chat_id))), '{}')
      from private.telegram_branches v join public.branches b on b.id = v.branch_id where b.shop_id = shop and num_nonnulls(v.user_id, v.chat_id) > 0),
    'last', (select jsonb_build_object('at', c.at, 'state', c.state) from private.calls c where c.shop_id = shop and c.what = 'alert' order by c.id desc limit 1),
    'code', case when t.code_expires > now() then t.link_code end, 'code_expires', case when t.code_expires > now() then t.code_expires end);
end;
$$;

-- Who gets the low ratings of one branch only: a person's Telegram user ID and a group's chat ID; empty = nobody. The first
-- ones of a shop turn its alerts on, as linking a group does.
create or replace function public.superadmin_branch_telegram(branch uuid, telegram_user text, telegram_chat text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  b public.branches;
  was private.telegram_branches;
  now_user text := nullif(btrim(telegram_user), '');
  now_chat text := nullif(btrim(telegram_chat), '');
begin
  perform private.need();
  select * into b from public.branches v where v.id = branch for update;
  perform private.the_shop(b.shop_id);
  if now_user !~ '^[0-9]{5,15}$' then
    raise exception 'A Telegram user ID has only digits, like 987654321.';
  end if;
  if now_chat !~ '^-?[0-9]{5,20}$' then
    raise exception 'A Telegram chat ID is a number, like -1001234567890.';
  end if;
  select * into was from private.telegram_branches t where t.branch_id = branch;
  if was.user_id is not distinct from now_user and was.chat_id is not distinct from now_chat then
    return;
  end if;
  if not exists (select private.alert_chats(b.shop_id, null, true)) then
    insert into private.telegram_shops as t (shop_id, enabled) values (b.shop_id, true) on conflict (shop_id) do update set enabled = true;
  end if;
  -- (the row stays when both are taken away: a backup then doesn't bring them back)
  insert into private.telegram_branches as t (branch_id, user_id, chat_id) values (branch, now_user, now_chat)
  on conflict (branch_id) do update set user_id = excluded.user_id, chat_id = excluded.chat_id;
  perform private.chat_moved(b.shop_id, was.user_id, now_user), private.chat_moved(b.shop_id, was.chat_id, now_chat);
  perform private.note('alert', b.shop_id, 'Changed who gets a branch''s alerts', b.name || ': ' || concat_ws(', ',
    case when was.user_id is distinct from now_user then 'user ID ' || case when now_user is null then 'removed' when was.user_id is null then 'added' else 'changed' end end,
    case when was.chat_id is distinct from now_chat then 'chat ID ' || case when now_chat is null then 'removed' when was.chat_id is null then 'added' else 'changed' end end));
end;
$$;

-- A test alert to everyone who gets a shop's alerts, or only one branch's; without a shop: does the bot's key work?
-- → [{ call, chat (its name) }]: each call's answer is asked below
drop function if exists public.superadmin_test_alert(uuid);
create or replace function public.superadmin_test_alert(shop uuid default null, branch uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  token text := (select b.bot_token from private.telegram_bot b);
  shop_name text;
  c record;
  call bigint;
  made jsonb := '[]';
begin
  if shop is null then perform private.need('view'); else perform private.need(); end if;
  if token is null then
    raise exception 'The Telegram bot isn''t set up yet.';
  end if;
  if shop is null then
    insert into private.calls (service, what, request)
    values ('telegram', 'bot', net.http_post(url := 'https://api.telegram.org/bot' || token || '/getMe', timeout_milliseconds := 8000)) returning id into call;
    return jsonb_build_array(jsonb_build_object('call', call));
  end if;
  shop_name := (private.the_shop(shop)).name;
  for c in
    select x.id, private.chat_name(shop, x.id) as name, exists (select 1 from private.telegram_shops t where t.shop_id = shop and t.chat_id = x.id) as every_branch,
      (select string_agg(b.name, ', ' order by b.created_at) from private.telegram_branches t join public.branches b on b.id = t.branch_id where b.shop_id = shop and x.id in (t.user_id, t.chat_id)) as branches
    from private.alert_chats(shop, null, true) x(id)
    where branch is null or x.id in (select v.id from private.telegram_branches t cross join lateral (values (t.user_id), (t.chat_id)) v(id) where t.branch_id = branch)
  loop
    insert into private.calls (service, what, shop_id, chat, request)
    values ('telegram', 'test', shop, c.id, net.http_post(url := 'https://api.telegram.org/bot' || token || '/sendMessage', timeout_milliseconds := 8000,
      body := jsonb_build_object('chat_id', c.id, 'parse_mode', 'HTML', 'text', '✅ <b>Test from Rately</b>' || E'\n' || 'The low ratings of '
        || private.telegram_escape(shop_name || case when c.every_branch then '' else ', ' || c.branches end) || ' arrive in this chat.'))) returning id into call;
    made := made || jsonb_build_object('call', call, 'chat', c.name);
  end loop;
  if made = '[]' then
    raise exception 'Link a group first, or fill in a branch''s Telegram.';
  end if;
  perform private.note('alert', shop, 'Sent a test alert', (select string_agg(m ->> 'chat', ', ') from jsonb_array_elements(made) m));
  return made;
end;
$$;
-- → { state: waiting | arrived | refused, why, ms }. The page asks a few times, a second apart.
create or replace function public.superadmin_alert_answer(call bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('view');
  perform private.read_answer(call);
  return (select jsonb_build_object('state', c.state, 'why', c.why, 'ms', c.ms) from private.calls c where c.id = call and c.what in ('test', 'bot'));
end;
$$;

-- "/link CODE" in a chat (the telegram-webhook function, see 003): the shop's alerts go there from now on
create or replace function public.telegram_link_chat(code text, chat text, title text)
returns table (shop_name text, max_stars int)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  t private.telegram_shops;
begin
  select * into t from private.telegram_shops v where v.link_code = upper(btrim(code)) and v.code_expires > now() and chat ~ '^-?[0-9]+$' for update;
  if t.shop_id is null then return; end if;
  update private.telegram_shops v set chat_id = chat, chat_title = left(title, 120), enabled = true, linked_at = now(), link_code = null, code_expires = null
  where v.shop_id = t.shop_id;
  perform private.chat_moved(t.shop_id, t.chat_id, chat), private.alerts_work(t.shop_id, chat);
  t.chat_title := left(title, 120);
  perform private.note('alert', t.shop_id, 'Linked a Telegram group', coalesce(t.chat_title, ''), by => null, from_device => 'Telegram');
  return query select s.name, t.max_stars from public.shops s where s.id = t.shop_id;
end;
$$;
revoke all on function public.telegram_link_chat(text, text, text) from public, anon, authenticated;
grant execute on function public.telegram_link_chat(text, text, text) to service_role;


-- ════ SYSTEM HEALTH ═══════════════════════════════════════════════════════════════════════════════════
--   hours    [[the hour, reviews]] of the last 24, the oldest first
--   open     what failed and isn't solved [{ type, shop, what, why, at }]; solved: the last 5 that were, with how
--   jobs     { backup { at, ok, why, bytes }, old { …, n }, erase { …, names } }: the last night's; scheduled: is pg_cron on?
--   last     { review, signin, alert { at, ms }, reports { at, n } }: when each service was last used
create or replace function public.superadmin_health() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  runs jsonb := '{}';
  scheduled boolean := false;
  erase_at timestamptz;
begin
  perform private.need('view');
  if to_regclass('cron.job_run_details') is not null then
    execute $q$
      select count(*) = 5, coalesce(jsonb_object_agg(j.jobname, jsonb_build_object('at', d.start_time, 'ok', d.status is distinct from 'failed', 'why', case when d.status = 'failed' then left(d.return_message, 200) end)) filter (where d.runid is not null), '{}')
      from cron.job j left join lateral (select * from cron.job_run_details v where v.jobid = j.jobid order by v.runid desc limit 1) d on true
      where j.jobname in ('backup', 'delete-old-reviews', 'erase-shops', 'ai-reports', 'read-answers') and j.active $q$ into scheduled, runs;
  end if;
  erase_at := (runs -> 'erase-shops' ->> 'at')::timestamptz;
  return jsonb_build_object('now', now(), 'scheduled', scheduled,
    'hours', (select jsonb_agg(jsonb_build_array(h.hour, coalesce(r.n, 0)) order by h.hour)
      from (select date_trunc('hour', now()) - make_interval(hours => i) as hour from generate_series(0, 23) i) h
      left join (select date_trunc('hour', v.created_at) as hour, count(*) as n from public.shops s join public.reviews v on v.shop_id = s.id and v.created_at >= date_trunc('hour', now()) - interval '23 hours'
                 where s.status <> 'deleted' group by 1) r on r.hour = h.hour),
    'open', (select coalesce(jsonb_agg(jsonb_build_object('type', f.type, 'shop', f.shop_id, 'what', f.what, 'why', f.why, 'at', f.at) order by f.at desc), '[]')
      from private.failures f join public.shops s on s.id = f.shop_id and s.status = 'active' where f.solved_at is null and (f.type = 'alert' or f.at > now() - interval '14 days')),
    'solved', (select coalesce(jsonb_agg(jsonb_build_object('type', f.type, 'shop', f.shop_id, 'what', f.what, 'why', f.how, 'at', f.at) order by f.at desc), '[]')
      from (select * from private.failures v where v.solved_at is not null order by v.at desc limit 5) f),
    'jobs', jsonb_build_object(
      'backup', coalesce(runs -> 'backup', '{}') || coalesce((select jsonb_build_object('at', c.at, 'bytes', sum(pg_column_size(c.data))) from private.copies c where c.kind = 'night' group by c.at order by c.at desc limit 1), '{}'),
      'old', coalesce(runs -> 'delete-old-reviews', '{}') || coalesce((select jsonb_build_object('at', c.ran_at, 'n', sum(c.deleted)) from public.review_cleanups c group by c.ran_at order by c.ran_at desc limit 1), '{}'),
      'erase', coalesce(runs -> 'erase-shops', '{}') || jsonb_build_object('names', (select coalesce(jsonb_agg(a.more), '[]') from private.activity a where a.what = 'Erased a deleted shop' and a.at >= erase_at)),
      'reports', runs -> 'ai-reports', 'answers', runs -> 'read-answers'),
    'last', jsonb_build_object(
      'review', (select max(v.at) from public.shops s cross join lateral (select max(r.created_at) as at from public.reviews r where r.shop_id = s.id) v),
      'signin', (select max(a.at) from private.activity a where a.type = 'signin'),
      'alert', (select jsonb_build_object('at', c.at, 'ms', c.ms) from private.calls c where c.service = 'telegram' and c.state = 'arrived' order by c.id desc limit 1),
      'reports', (select jsonb_build_object('at', max(a.created_at), 'n', count(*)) from public.ai_reports a
                  where a.report is not null and a.created_at > (select max(v.created_at) - interval '30 minutes' from public.ai_reports v where v.report is not null))));
end;
$$;


-- ════ DATABASE & STORAGE ══════════════════════════════════════════════════════════════════════════════
--   bytes, limit       the database, and what the plan includes (private.rately, 005)
--   files              { n, bytes, limit }: the logo files; old: the ones no shop and no backup uses, for the page to remove
--   months             { "2026-12": bytes }: the last size known in each month
--   tables             [{ name, rows, bytes }]     shops { id: bytes }: about how much room each shop's rows take
create or replace function public.superadmin_database() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  files jsonb := '{}';
  tables jsonb := '[]';
  t record;
  n bigint;
  review_bytes numeric;
begin
  perform private.need('view');
  for t in select * from (values ('Reviews', 'public.reviews'), ('AI reports', 'public.ai_reports'), ('Telegram alerts and AI calls', 'private.calls'), ('Activity log', 'private.activity'),
      ('Payments', 'public.shop_payments'), ('Settings of the shops', 'public.site_settings'), ('Logins', 'auth.users'), ('Branches', 'public.branches'), ('Shops', 'public.shops'),
      ('Backups', 'private.copies'), ('Deleted, kept 14 days', 'private.removed')) v(name, tbl) loop
    execute format('select count(*) from %s', t.tbl) into n;
    tables := tables || jsonb_build_object('name', t.name, 'table', split_part(t.tbl, '.', 2), 'rows', n, 'bytes', pg_total_relation_size(t.tbl::regclass));
    if t.tbl = 'public.reviews' then
      review_bytes := pg_total_relation_size('public.reviews') / greatest(n, 1);
    end if;
  end loop;
  if to_regclass('storage.objects') is not null then
    execute $q$ select jsonb_build_object('n', count(*), 'bytes', coalesce(sum((o.metadata ->> 'size')::bigint), 0), 'old', coalesce(jsonb_agg(o.name) filter (where o.created_at < now() - interval '1 day'
        and not exists (select 1 from public.site_settings st where st.key = 'look' and strpos(st.value ->> 'logo', o.name) > 0)
        and not exists (select 1 from private.copies c where strpos(c.data -> 'settings' -> 'look' ->> 'logo', o.name) > 0)), '[]'))
      from storage.objects o where o.bucket_id = 'logos' $q$ into files;
  end if;
  return (select jsonb_build_object('bytes', pg_database_size(current_database()), 'limit', r.database_gb * 1073741824, 'files', files || jsonb_build_object('limit', r.files_gb * 1073741824),
    'months', (select coalesce(jsonb_object_agg(m.month, m.bytes), '{}') from (select distinct on (to_char(s.day, 'YYYY-MM')) to_char(s.day, 'YYYY-MM') as month, s.bytes from private.sizes s order by 1, s.day desc) m),
    'tables', tables,
    'shops', (select coalesce(jsonb_object_agg(s.id, round(coalesce(v.n, 0) * review_bytes + coalesce(a.bytes, 0))), '{}')
      from public.shops s left join (select r.shop_id, count(*) as n from public.reviews r group by 1) v on v.shop_id = s.id
      left join (select a.shop_id, sum(pg_column_size(a.stats) + pg_column_size(a.report)) as bytes from public.ai_reports a group by 1) a on a.shop_id = s.id))
    from private.rately r);
end;
$$;


-- ════ WHEN ════════════════════════════════════════════════════════════════════════════════════════════
-- pg_cron counts in UTC. The two others are older: delete-old-reviews (1:00, schema.sql) and ai-reports (every hour, 002).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('backup', '0 0 * * *', 'select private.nightly_backup()');
    perform cron.schedule('erase-shops', '30 1 * * *', 'select private.erase_shops()');
    perform cron.schedule('read-answers', '*/5 * * * *', 'select private.read_answers()');
  else
    raise notice 'pg_cron is off: turn it on in Database > Extensions, then run this file again.';
  end if;
  -- the first backup is made now, and the first size of the chart
  if not exists (select 1 from private.copies) then
    perform private.copy_shops('night');
  end if;
  insert into private.sizes (day, bytes) values (current_date, pg_database_size(current_database())) on conflict (day) do nothing;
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
alter table private.copies enable row level security;
alter table private.sizes enable row level security;
alter table private.failures enable row level security;

commit;
