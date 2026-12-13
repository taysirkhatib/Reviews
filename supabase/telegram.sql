-- ══════════════════════════════════════════════════════════════════════════════════════════════════
-- TELEGRAM ALERTS (optional add-on): a Telegram message for every rating with 1 or 2 stars.
--
-- HOW TO USE
--   1. Copy this whole file into Supabase > SQL Editor > New query.
--   2. Fill in the two ✏️ lines just below, THERE in the SQL Editor (not in this file: the token is a
--      password, it must not be saved in the project).
--      chat_id for a GROUP: add the bot to the group, then add @RawDataBot for a moment: it posts the
--      group's id ("chat": {"id": -100…}). A group's id starts with -100; the shorter id some apps show
--      (without the 100) gets "chat not found".
--   3. Press Run. A sample message arrives in Telegram.
--   4. For the "Mark as contacted" button under each message: set up the telegram-webhook function
--      once (README, "Telegram alerts"). Without it the messages still arrive; the button does nothing.
--
-- To switch it off: same steps with "false" on the enabled line (leave the ✏️ lines as they are: the token
-- saved the first time is kept). To switch it on again: "true" and Run.
-- ══════════════════════════════════════════════════════════════════════════════════════════════════

drop table if exists pg_temp.telegram_input;
create temp table telegram_input as select
  true                      as enabled,       -- true = send messages, false = stop them
  'PASTE_BOT_TOKEN_HERE'    as bot_token,     -- ✏️ from @BotFather, like '123456789:AAHk3x...'
  'PASTE_CHAT_ID_HERE'      as chat_id,       -- ✏️ a number like '987654321' (a group's: '-100…', see step 2)
  'BLEND'                   as company,       -- the name at the top of each message
  2                         as max_stars,     -- a question rated this or lower sends a message
  'Asia/Beirut'             as time_zone,     -- for the time in the message
  '961'                     as country_code;  -- for the WhatsApp link


-- ══════════════════════════════════ nothing to change below this line ══════════════════════════════════
-- The token is kept in the database (schema "private", which the website can't reach), and the database
-- sends the message itself after the rating is saved. If Telegram fails, the rating is still saved.
-- Made-up reviews from test-data.sql never send a message. The message's layout: telegram_message().

create extension if not exists pg_net with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- the saved settings (one row)
create table if not exists private.telegram_alerts (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  bot_token text,
  chat_id text,
  max_stars int not null default 2 check (max_stars between 1 and 5),
  company text,
  time_zone text not null default 'Asia/Beirut',
  country_code text not null default '961',
  updated_at timestamptz not null default now()
);
insert into private.telegram_alerts (id) values (true) on conflict (id) do nothing;
-- the "Contacted" button: a random password Telegram sends with every button press (made once, kept)
alter table private.telegram_alerts add column if not exists webhook_secret text;
alter table private.telegram_alerts add column if not exists webhook_url text;
update private.telegram_alerts
  set webhook_secret = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
  where webhook_secret is null;
revoke all on private.telegram_alerts from public, anon, authenticated;
-- a second lock (Supabase asks for it): with Row Level Security on and no rules, no website login can read a row
alter table private.telegram_alerts enable row level security;

-- older version of this file
drop function if exists private.telegram_setup(text, text, text, int, text, text);
drop function if exists private.telegram_on();
drop function if exists private.telegram_off();
drop function if exists private.telegram_test();


-- ─── helpers ──────────────────────────────────────────────────────────────────────────────────────
-- the questions of a review: wording and order from Settings > Questions ("coffee" → "Coffee" otherwise)
create or replace function private.telegram_questions(r jsonb)
returns table (label text, stars int)
language sql stable set search_path = public, private as $$
  select coalesce(nullif(btrim(saved.entry ->> 'label'), ''), initcap(replace(a.attname, '_', ' '))),
         (r ->> a.attname)::int
  from pg_attribute a
  left join lateral (
    select e.entry, e.pos
    from public.site_settings s,
         jsonb_array_elements(case when jsonb_typeof(s.value) = 'array' then s.value else '[]' end)
           with ordinality as e(entry, pos)
    where s.key = 'questions' and e.entry ->> 'key' = a.attname
    limit 1
  ) saved on true
  where a.attrelid = 'public.reviews'::regclass and a.attnum > 0 and not a.attisdropped
    and a.atttypid = 'int4'::regtype and a.attname <> 'overall'
    and jsonb_typeof(r -> a.attname) = 'number'
  order by saved.pos nulls last, a.attnum
$$;

create or replace function private.telegram_escape(value text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(coalesce(value, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;')
$$;

drop function if exists private.telegram_stars(int); -- older version of this file (stars)

-- ─── THE MESSAGE (change the layout here) ─────────────────────────────────────────────────────────
--   Low rating · BLEND                        (bold)
--   Main branch · Mon 07 Dec 2026, 14:32
--
--   Overall: 2/5                              (bold)
--   Speed of service: 1/5                     (bold: at or below max_stars)
--   Friendly staff: 3/5
--   What was wrong: Not hot enough            (when the customer picked one)
--   Order: Iced latte, large                  (when they wrote it)
--
--   Comment                                   (bold)
--   │ Waited 20 minutes and the coffee was cold.
--
--   Customer                                  (bold)
--   70 123 456 · WhatsApp                     (a name too, on older ratings that had one)
create or replace function private.telegram_message(r jsonb) returns text
language plpgsql stable set search_path = public, private as $$
declare
  s private.telegram_alerts%rowtype;
  branch_name text;
  q record;
  line text;
  reason text;
  the_name text := nullif(btrim(r ->> 'contact_name'), '');
  the_phone text := nullif(btrim(r ->> 'contact_phone'), '');
  the_comment text := nullif(btrim(r ->> 'comment'), '');
  digits text;
  msg text;
begin
  select * into s from private.telegram_alerts;
  select b.name into branch_name from public.branches b where b.id = (r ->> 'branch_id')::uuid;

  msg := '<b>Low rating' || coalesce(' · ' || telegram_escape(s.company), '') || E'</b>\n'
      || coalesce(telegram_escape(branch_name) || ' · ', '')
      || to_char(coalesce((r ->> 'created_at')::timestamptz, now()) at time zone s.time_zone, 'Dy DD Mon YYYY, HH24:MI')
      || E'\n\n<b>Overall: ' || (r ->> 'overall') || E'/5</b>\n';
  for q in select * from telegram_questions(r) loop
    line := telegram_escape(q.label) || ': ' || q.stars || '/5';
    msg := msg || case when q.stars <= s.max_stars then '<b>' || line || '</b>' else line end || E'\n';
  end loop;
  -- "What was wrong?" and "What was your order?" (asked on the rating page after a low rating)
  for reason in
    select value from jsonb_each_text(case when jsonb_typeof(r -> 'reasons') = 'object' then r -> 'reasons' else '{}' end)
  loop
    msg := msg || '<b>What was wrong:</b> ' || telegram_escape(reason) || E'\n';
  end loop;
  if nullif(btrim(r ->> 'order_details'), '') is not null then
    msg := msg || '<b>Order:</b> ' || telegram_escape(btrim(r ->> 'order_details')) || E'\n';
  end if;

  msg := msg || E'\n<b>Comment</b>\n'
      || case when the_comment is not null
           then '<blockquote>' || telegram_escape(the_comment) || '</blockquote>'
           else '<i>No comment left</i>' end
      || E'\n\n<b>Customer</b>\n';

  if the_name is null and the_phone is null then
    msg := msg || '<i>No contact details left</i>';
  else
    if the_name is not null then
      msg := msg || telegram_escape(the_name) || E'\n';
    end if;
    if the_phone is not null then
      -- digits with the country code, like the dashboard's WhatsApp link
      digits := regexp_replace(the_phone, '[^0-9+]', '', 'g');
      digits := case
        when digits like '+%' then substr(digits, 2)
        when digits like '00%' then substr(digits, 3)
        else s.country_code || regexp_replace(digits, '^0+', '')
      end;
      msg := msg || telegram_escape(the_phone) || ' · <a href="https://wa.me/' || digits || '">WhatsApp</a>';
    end if;
  end if;
  return rtrim(msg, E'\n');
end;
$$;


-- ─── sending ──────────────────────────────────────────────────────────────────────────────────────
-- review_id: the rating the "Contacted" button under the message marks ('test' for the sample message)
drop function if exists private.telegram_send(text);
create or replace function private.telegram_send(text_to_send text, review_id text) returns bigint
language plpgsql set search_path = private, extensions as $$
declare
  s private.telegram_alerts%rowtype;
begin
  select * into s from private.telegram_alerts;
  return net.http_post(
    url := 'https://api.telegram.org/bot' || s.bot_token || '/sendMessage',
    body := jsonb_build_object('chat_id', s.chat_id, 'text', text_to_send, 'parse_mode', 'HTML',
                               'disable_web_page_preview', true,
                               'reply_markup', jsonb_build_object('inline_keyboard', jsonb_build_array(
                                 jsonb_build_array(jsonb_build_object(
                                   'text', 'Mark as contacted',
                                   'callback_data', 'contacted:' || review_id)))))
  );
end;
$$;

-- every new review: a low one sends a message (when switched on). Kept out of "public", so the website's
-- API never lists it.
drop trigger if exists reviews_telegram_alert on public.reviews;
drop function if exists public.telegram_alert_on_review(); -- older version of this file
create or replace function private.telegram_alert_on_review() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare
  s private.telegram_alerts%rowtype;
  r jsonb := to_jsonb(new);
  lowest int;
begin
  select * into s from private.telegram_alerts;
  if not coalesce(s.enabled, false) or s.bot_token is null or s.chat_id is null then
    return null;
  end if;
  if new.device_id = '00000000-0000-4000-8000-000000000500' then
    return null; -- made-up reviews from test-data.sql
  end if;
  select min(stars) into lowest from private.telegram_questions(r);
  if least(coalesce(lowest, 5), new.overall) > s.max_stars then
    return null;
  end if;
  perform private.telegram_send(private.telegram_message(r), new.id::text);
  return null;
exception when others then
  raise warning 'Telegram alert not sent: %', sqlerrm; -- never lose a rating over a message
  return null;
end;
$$;
revoke all on function private.telegram_alert_on_review() from public, anon, authenticated;

create trigger reviews_telegram_alert after insert on public.reviews
  for each row execute function private.telegram_alert_on_review();

revoke all on function private.telegram_questions(jsonb), private.telegram_message(jsonb), private.telegram_send(text, text),
  private.telegram_escape(text)
  from public, anon, authenticated;


-- ─── the "Contacted" button ───────────────────────────────────────────────────────────────────────
-- A press goes Telegram → the telegram-webhook Edge Function (supabase/functions/telegram-webhook) → here.
-- Only that function may call these three (it holds Supabase's secret key); the website can't.

-- what the function needs to check a press and answer Telegram (nothing while alerts are off)
create or replace function public.telegram_webhook_settings()
returns table (bot_token text, chat_id text, webhook_secret text)
language sql stable security definer set search_path = private as $$
  select bot_token, chat_id, webhook_secret from private.telegram_alerts where enabled
$$;

-- marks one rating as contacted and changes nothing else about it. Answers 'done', 'already' (marked
-- before, e.g. on the website: not an error) or 'missing' (the rating was deleted since).
create or replace function public.telegram_mark_contacted(review uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  update public.reviews set contacted = true where id = review and not contacted;
  if found then
    return 'done';
  elsif exists (select 1 from public.reviews where id = review) then
    return 'already';
  end if;
  return 'missing';
end;
$$;

-- the function's address, saved when its page is opened: running this file again (a new bot token, say)
-- then connects the button by itself
create or replace function public.telegram_webhook_connected(url text) returns void
language sql security definer set search_path = private as $$
  update private.telegram_alerts set webhook_url = url
  where id and url ~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?/functions/v1/telegram-webhook$'
$$;

revoke all on function public.telegram_webhook_settings(), public.telegram_mark_contacted(uuid),
  public.telegram_webhook_connected(text) from public, anon, authenticated;
grant execute on function public.telegram_webhook_settings(), public.telegram_mark_contacted(uuid),
  public.telegram_webhook_connected(text) to service_role;


-- ─── save what was filled in at the top, and send a sample ─────────────────────────────────────────
do $$
declare
  given record;
  token text;
  chat text;
  saved private.telegram_alerts%rowtype;
  sample jsonb;
  col text;
  i int := 0;
begin
  select * into given from pg_temp.telegram_input;
  -- a line still saying PASTE_… keeps what was saved before
  token := case when btrim(given.bot_token) ~ '^PASTE_' then null else nullif(btrim(given.bot_token), '') end;
  chat := case when btrim(given.chat_id) ~ '^PASTE_' then null else nullif(btrim(given.chat_id), '') end;

  if token ~ '^bot' then
    raise exception 'Paste the token without "bot" in front: just 123456789:AAH...';
  end if;
  if token !~ '^[0-9]+:[A-Za-z0-9_-]{20,}$' then
    raise exception 'The bot_token line isn''t a bot token. Copy it from @BotFather: 123456789:AAH...';
  end if;
  if chat !~ '^-?[0-9]+$' then
    raise exception 'The chat_id line isn''t a chat id. It is a number like 987654321 (a group''s starts with -100).';
  end if;
  if given.max_stars not between 1 and 5 then
    raise exception 'max_stars must be 1 to 5.';
  end if;
  if not exists (select 1 from pg_timezone_names where name = given.time_zone) then
    raise exception 'Unknown time_zone %, e.g. Asia/Beirut.', given.time_zone;
  end if;
  if given.country_code !~ '^[0-9]{1,4}$' then
    raise exception 'country_code is digits only, e.g. 961.';
  end if;

  update private.telegram_alerts set
    enabled = given.enabled,
    bot_token = coalesce(token, bot_token),
    chat_id = coalesce(chat, chat_id),
    company = nullif(btrim(given.company), ''),
    max_stars = given.max_stars,
    time_zone = given.time_zone,
    country_code = given.country_code,
    updated_at = now()
  where id
  returning * into saved;

  if saved.enabled and (saved.bot_token is null or saved.chat_id is null) then
    raise exception 'Fill in the bot_token and chat_id lines at the top (✏️), then Run again.';
  end if;
  if not saved.enabled then
    return;
  end if;

  -- the "Contacted" button: connect it again (needed after a new bot token) once the function's page
  -- has been opened the first time
  if saved.webhook_url is not null then
    perform net.http_post(
      url := 'https://api.telegram.org/bot' || saved.bot_token || '/setWebhook',
      body := jsonb_build_object('url', saved.webhook_url, 'secret_token', saved.webhook_secret,
                                 'allowed_updates', jsonb_build_array('callback_query'))
    );
  end if;

  -- a sample low rating (nothing is saved)
  sample := jsonb_build_object(
    'overall', 2,
    'comment', 'This is a sample message. Telegram alerts are set up correctly.',
    'reasons', jsonb_build_object('sample', 'Not hot enough'),
    'order_details', 'Iced latte, large',
    'contact_phone', '70 123 456',
    'branch_id', (select id from public.branches where is_default),
    'created_at', now()
  );
  for col in
    select a.attname from pg_attribute a
    where a.attrelid = 'public.reviews'::regclass and a.attnum > 0 and not a.attisdropped
      and a.atttypid = 'int4'::regtype and a.attname <> 'overall'
    order by a.attnum
  loop
    sample := sample || jsonb_build_object(col, (array[1, 3, 2, 4])[i % 4 + 1]);
    i := i + 1;
  end loop;
  perform private.telegram_send(private.telegram_message(sample), 'test');
end;
$$;

drop table if exists pg_temp.telegram_input;

-- the answer shown under Run
select case when enabled
  then '✅ Telegram alerts are ON. A sample message was sent to chat ' || chat_id || '. '
       || 'Nothing arrived after a minute? Run this to see Telegram''s answers ("chat not found" in a group: the id must start with -100): '
       || 'select created, status_code, content from net._http_response order by id desc limit 3;'
       || case when webhook_url is null
            then ' The "Contacted" button under each message works once the telegram-webhook function is set up (README, "Telegram alerts").'
            else '' end
  else '⏸ Telegram alerts are OFF. No messages are sent (the token is kept).'
end as result
from private.telegram_alerts;
