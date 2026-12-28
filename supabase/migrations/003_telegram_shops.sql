-- RATELY 003: TELEGRAM ALERTS FOR EVERY SHOP, FROM ONE RATELY BOT
-- Replaces supabase/telegram.sql (one shop, its own bot). Run after 001. Safe to run again.
-- A rating with a low star count sends a message to the Telegram chat its shop linked; under it, "WhatsApp <name>"
-- and "Mark as contacted" (the telegram-webhook function).
--
-- HOW TO USE
--   1. Once, in the SQL Editor (the token is a password: type it there, never in a file):
--        select public.telegram_set_bot('123456789:AAH...', 'RatelyBot');   -- the token and username from @BotFather
--   2. Once: set up the telegram-webhook function (README, "Telegram alerts") and open its address in a browser.
--   3. Per shop, in super admin: Settings > Alerts & AI > Link a group. Someone in the shop's group adds the bot and
--      sends "/link CODE" there. The bot answers "✅ Linked". This chat gets the low ratings of every branch.
--   4. Per branch, in super admin: Branches > Telegram: the user ID of a person and the chat ID of a group that get the
--      low ratings of this branch only. "/id" in a chat with the bot answers both. A person has to press Start in the bot
--      first: Telegram doesn't let a bot write to somebody who never did.
-- A shop that used telegram.sql keeps its alerts: its bot becomes Rately's, its chat stays linked to shop #1.

begin;

create extension if not exists pg_net with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- the bot (one row): its password, and the random password Telegram sends with every button press and message
create table if not exists private.telegram_bot (
  id boolean primary key default true check (id),
  bot_token text,
  bot_username text,
  webhook_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  webhook_url text
);
insert into private.telegram_bot (id) values (true) on conflict (id) do nothing;

-- each shop's alerts: the chat they go to, from how many stars, and the code that links a chat (one use, 24 hours)
create table if not exists private.telegram_shops (
  shop_id uuid primary key references public.shops (id) on delete cascade,
  enabled boolean not null default true,
  chat_id text,
  chat_title text,
  max_stars int not null default 2 check (max_stars between 1 and 5),
  link_code text unique,
  code_expires timestamptz,
  linked_at timestamptz
);
-- who gets the low ratings of one branch only: a person (their Telegram user ID) and a group (its chat ID)
create table if not exists private.telegram_branches (
  branch_id uuid primary key references public.branches (id) on delete cascade,
  user_id text check (user_id ~ '^[0-9]{5,15}$'),
  chat_id text check (chat_id ~ '^-?[0-9]{5,20}$')
);
-- the chats Telegram refuses now: since when, and why (set and cleared in 007)
create table if not exists private.telegram_trouble (
  shop_id uuid not null references public.shops (id) on delete cascade,
  chat text not null,
  at timestamptz not null default now(),
  why text not null default '',
  primary key (shop_id, chat)
);
revoke all on private.telegram_bot, private.telegram_shops, private.telegram_branches, private.telegram_trouble from public, anon, authenticated;
alter table private.telegram_bot enable row level security;
alter table private.telegram_shops enable row level security;
alter table private.telegram_branches enable row level security;
alter table private.telegram_trouble enable row level security;

-- the chats that get a branch's low ratings, each once: its shop's and its own. every: those of all its shop's branches
create or replace function private.alert_chats(shop uuid, branch uuid, every boolean default false) returns setof text
language sql stable set search_path = '' as $$
  select t.chat_id from private.telegram_shops t where t.shop_id = shop and t.chat_id is not null
  union
  select c.id from private.telegram_branches t
  join public.branches b on b.id = t.branch_id and b.shop_id = shop
  cross join lateral (values (t.user_id), (t.chat_id)) c(id)
  where c.id is not null and (every or b.id = branch)
$$;
revoke all on function private.alert_chats(uuid, uuid, boolean) from public, anon, authenticated;

-- telegram.sql's settings move here, then its table goes
drop trigger if exists reviews_telegram_alert on public.reviews;
do $$
begin
  if to_regclass('private.telegram_alerts') is not null then
    update private.telegram_bot b
    set bot_token = a.bot_token, webhook_secret = coalesce(a.webhook_secret, b.webhook_secret), webhook_url = a.webhook_url
    from private.telegram_alerts a
    where b.bot_token is null and a.bot_token is not null;
    insert into private.telegram_shops (shop_id, enabled, chat_id, max_stars, linked_at)
    select (select id from public.shops where slug = 'blend'), a.enabled, a.chat_id, a.max_stars, a.updated_at
    from private.telegram_alerts a
    where a.chat_id is not null
    on conflict (shop_id) do nothing;
    drop table private.telegram_alerts;
  end if;
end;
$$;
drop function if exists private.telegram_wa_digits(text);
drop function if exists private.telegram_send(text, text, text, text);
drop function if exists public.telegram_webhook_settings();
drop function if exists public.telegram_mark_contacted(uuid);


-- ─── helpers ──────────────────────────────────────────────────────────────────────────────────────
-- the questions of a review: key, wording and order from its shop's Settings > Questions ("coffee" → "Coffee"
-- otherwise)
create or replace function private.telegram_questions(r jsonb)
returns table (key text, label text, stars int)
language sql stable set search_path = public, private as $$
  select a.attname::text,
         coalesce(nullif(btrim(saved.entry ->> 'label'), ''), initcap(replace(a.attname, '_', ' '))),
         (r ->> a.attname)::int
  from pg_attribute a
  left join lateral (
    select e.entry, e.pos
    from public.site_settings s,
         jsonb_array_elements(case when jsonb_typeof(s.value) = 'array' then s.value else '[]' end)
           with ordinality as e(entry, pos)
    where s.shop_id = (r ->> 'shop_id')::uuid and s.key = 'questions' and e.entry ->> 'key' = a.attname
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

-- a phone number as WhatsApp wants it: digits with the country code (like the dashboard's WhatsApp link).
-- A leading + or 00 already has the country code; otherwise the shop's goes in front and the number's leading
-- zeros go. null when there is no number.
create or replace function private.telegram_wa_digits(phone text, country text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  digits text := regexp_replace(coalesce(phone, ''), '[^0-9+]', '', 'g');
begin
  if digits !~ '[0-9]' then
    return null;
  end if;
  digits := case
    when digits like '+%' then substr(digits, 2)
    when digits like '00%' then substr(digits, 3)
    else country || regexp_replace(digits, '^0+', '')
  end;
  return nullif(regexp_replace(digits, '[^0-9]', '', 'g'), ''); -- a + in the middle would break the link
end;
$$;

-- ─── THE MESSAGE (change the layout here) ─────────────────────────────────────────────────────────
--   🚨 LOW RATING · BLEND                        (bold; the shop's name)
--   📍 Main branch  ·  🪑 Table 5  ·  🛍 Takeaway / delivery     (the table and the order type only when the review has one)
--   🕑 Mon 07 Dec 2026 · 14:32                    (in the shop's time zone)
--
--   🔴 Speed Service  ★★☆☆☆                      (Settings > Questions order; 🔴 1–2, 🟡 3, 🟢 4–5;
--   🟡 Friendly staff  ★★★☆☆                       the label bold at or below the shop's max_stars)
--   🔴 Coffee quality  ★☆☆☆☆
--        ↳ Not hot enough                         ("What was wrong?" under its question, italic)
--
--   🧾 Order: Iced latte, large + croissant       (each part below only when it was filled in)
--
--   💬 What the customer said
--   │ Waited 20 minutes and the coffee was cold.  (a quote, italic)
--
--   📝 How did you hear about us? Instagram      (the boxes added in Settings > Questions)
--
--   👤 Ahmad Khalil                               (bold)
--   📞 +961 70 123 456
-- The overall rating is not shown (it still sends a message, see telegram_alert_on_review). The buttons
-- under the message (WhatsApp, Mark as contacted): telegram_send().
create or replace function private.telegram_message(r jsonb) returns text
language plpgsql stable set search_path = public, private as $$
declare
  shop public.shops%rowtype;
  stars_max int;
  branch_name text;
  type_label text;
  q record;
  item record;
  sections text[] := '{}';
  part text;
  shown_keys text[] := '{}';
  reasons jsonb := case when jsonb_typeof(r -> 'reasons') = 'object' then r -> 'reasons' else '{}' end;
  answers jsonb := case when jsonb_typeof(r -> 'answers') = 'object' then r -> 'answers' else '{}' end;
  the_order text := nullif(btrim(r ->> 'order_details'), '');
  the_comment text := nullif(btrim(r ->> 'comment'), '');
  the_name text := nullif(btrim(r ->> 'contact_name'), '');
  the_phone text := nullif(btrim(r ->> 'contact_phone'), '');
begin
  select * into shop from public.shops s where s.id = (r ->> 'shop_id')::uuid;
  select t.max_stars into stars_max from private.telegram_shops t where t.shop_id = shop.id;
  select b.name into branch_name from public.branches b where b.id = (r ->> 'branch_id')::uuid;
  type_label := coalesce(
    (select st.value ->> (r ->> 'order_type') from public.site_settings st where st.shop_id = shop.id and st.key = 'order_types'),
    case r ->> 'order_type' when 'inhouse' then 'In-house' when 'takeaway' then 'Takeaway / delivery'
      when 'pickup' then 'Takeaway' when 'delivery' then 'Delivery' end);

  -- the header: what, where, when
  sections := sections || (
    '🚨 <b>LOW RATING · ' || telegram_escape(shop.name) || E'</b>\n'
    || coalesce(nullif(concat_ws('  ·  ', '📍 ' || nullif(telegram_escape(branch_name), ''), '🪑 ' || nullif(telegram_escape(r ->> 'table_name'), ''), '🛍 ' || nullif(telegram_escape(type_label), '')), '')
                || E'\n', '')
    || '🕑 ' || to_char(coalesce((r ->> 'created_at')::timestamptz, now()) at time zone shop.time_zone,
                        'Dy DD Mon YYYY · HH24:MI'));

  -- the questions, each with its "What was wrong?" pick under it
  part := '';
  for q in select * from telegram_questions(r) loop
    part := part
      || case when q.stars <= 2 then '🔴' when q.stars = 3 then '🟡' else '🟢' end || ' '
      || case when q.stars <= stars_max then '<b>' || telegram_escape(q.label) || '</b>' else telegram_escape(q.label) end
      || '  ' || repeat('★', greatest(least(q.stars, 5), 0)) || repeat('☆', 5 - greatest(least(q.stars, 5), 0))
      || E'\n';
    if nullif(btrim(reasons ->> q.key), '') is not null then
      part := part || '     ↳ <i>' || telegram_escape(btrim(reasons ->> q.key)) || E'</i>\n';
    end if;
    shown_keys := shown_keys || q.key;
  end loop;
  -- picks whose question isn't in the list above (a question removed since): at the end of the block
  for item in select e.key, e.value from jsonb_each_text(reasons) e where e.key <> all (shown_keys) order by e.key loop
    if nullif(btrim(item.value), '') is not null then
      part := part || '     ↳ <i>' || telegram_escape(btrim(item.value)) || E'</i>\n';
    end if;
  end loop;
  if part <> '' then
    sections := sections || rtrim(part, E'\n');
  end if;

  if the_order is not null then
    sections := sections || ('🧾 <b>Order:</b> ' || telegram_escape(the_order));
  end if;
  if the_comment is not null then
    sections := sections || (E'💬 <b>What the customer said</b>\n<blockquote><i>' || telegram_escape(the_comment)
                             || '</i></blockquote>');
  end if;

  -- the boxes added in Settings > Questions (site_settings "fields", src/core/fields.js), in their order; an
  -- answer to a box deleted since shows as "Other answer", like the dashboard
  part := '';
  for item in
    select a.key, btrim(a.value) as answer, coalesce(nullif(btrim(saved.entry ->> 'label'), ''), 'Other answer') as label
    from jsonb_each_text(answers) a
    left join lateral (
      select e.entry, e.pos
      from public.site_settings st,
           jsonb_array_elements(case when jsonb_typeof(st.value) = 'array' then st.value else '[]' end)
             with ordinality as e(entry, pos)
      where st.shop_id = shop.id and st.key = 'fields' and e.entry ->> 'key' = a.key
      limit 1
    ) saved on true
    where nullif(btrim(a.value), '') is not null
    order by saved.pos nulls last, a.key
  loop
    part := part || '📝 <b>' || telegram_escape(item.label) || '</b> ' || telegram_escape(item.answer) || E'\n';
  end loop;
  if part <> '' then
    sections := sections || rtrim(part, E'\n');
  end if;

  -- who left it: "+961 70 123 456" (a number already starting with + or 00 keeps its own country code)
  part := concat_ws(E'\n',
    '👤 <b>' || nullif(telegram_escape(the_name), '') || '</b>',
    '📞 ' || nullif(telegram_escape(case
      when the_phone like '+%' then the_phone
      when the_phone like '00%' then '+' || substr(the_phone, 3)
      else '+' || shop.country_code || ' ' || regexp_replace(the_phone, '^0+', '') end), ''));
  if part <> '' then
    sections := sections || part;
  end if;

  return array_to_string(sections, E'\n\n');
end;
$$;


-- ─── sending ──────────────────────────────────────────────────────────────────────────────────────
-- The buttons under the message, in one row:
--   💬 WhatsApp Ahmad     opens a chat with the customer (only when they left a phone number); "WhatsApp
--                         customer" when they left no name. phone_digits: private.telegram_wa_digits()
--   ✅ Mark as contacted  review_id: the rating it marks
create or replace function private.telegram_send(chat text, text_to_send text, review_id text,
                                                 phone_digits text default null, first_name text default null)
returns bigint
language plpgsql set search_path = private, extensions as $$
declare
  buttons jsonb := '[]';
begin
  if nullif(phone_digits, '') is not null then
    buttons := buttons || jsonb_build_array(jsonb_build_object(
      'text', '💬 WhatsApp ' || coalesce(left(nullif(btrim(first_name), ''), 30), 'customer'),
      'url', 'https://wa.me/' || phone_digits));
  end if;
  buttons := buttons || jsonb_build_array(jsonb_build_object(
    'text', '✅ Mark as contacted',
    'callback_data', 'contacted:' || review_id));
  return net.http_post(
    url := 'https://api.telegram.org/bot' || (select bot_token from private.telegram_bot) || '/sendMessage',
    body := jsonb_build_object('chat_id', chat, 'text', text_to_send, 'parse_mode', 'HTML',
                               'disable_web_page_preview', true,
                               'reply_markup', jsonb_build_object('inline_keyboard', jsonb_build_array(buttons))),
    timeout_milliseconds := 10000
  );
end;
$$;
-- the message of one review, to a chat. → pg_net's number of the call
create or replace function private.telegram_alert(r public.reviews, chat text) returns bigint
language sql set search_path = public, private as $$
  select private.telegram_send(chat, private.telegram_message(to_jsonb(r)), r.id::text,
    private.telegram_wa_digits(r.contact_phone, (select country_code from public.shops where id = r.shop_id)),
    (regexp_split_to_array(btrim(r.contact_name), '\s+'))[1])
$$;

-- every new review: a low one sends a message to its shop's chat and to its branch's own (when the alerts are on). Kept
-- out of "public", so the website's API never lists it.
create or replace function private.telegram_alert_on_review() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare
  t private.telegram_shops%rowtype;
  r jsonb := to_jsonb(new);
  lowest int;
  to_chat text;
begin
  select * into t from private.telegram_shops where shop_id = new.shop_id;
  if not coalesce(t.enabled, false) or (select bot_token from private.telegram_bot) is null then
    return null;
  end if;
  if new.device_id = '00000000-0000-4000-8000-000000000500' then
    return null; -- made-up reviews from test-data.sql
  end if;
  select min(stars) into lowest from private.telegram_questions(r);
  if least(coalesce(lowest, 5), new.overall) > t.max_stars then
    return null;
  end if;
  for to_chat in select private.alert_chats(new.shop_id, new.branch_id) loop
    insert into private.calls (service, what, shop_id, review_id, chat, request)
    values ('telegram', 'alert', new.shop_id, new.id, to_chat, private.telegram_alert(new, to_chat));
  end loop;
  return null;
exception when others then
  raise warning 'Telegram alert not sent: %', sqlerrm; -- never lose a rating over a message
  return null;
end;
$$;
revoke all on function private.telegram_alert_on_review() from public, anon, authenticated;

create trigger reviews_telegram_alert after insert on public.reviews
  for each row execute function private.telegram_alert_on_review();

revoke all on function private.telegram_questions(jsonb), private.telegram_message(jsonb),
  private.telegram_send(text, text, text, text, text), private.telegram_alert(public.reviews, text), private.telegram_escape(text),
  private.telegram_wa_digits(text, text)
  from public, anon, authenticated;


-- ─── the bot ──────────────────────────────────────────────────────────────────────────────────────
-- Saves Rately's bot (SQL Editor only, see step 1). With the webhook already set up, it is connected to the new
-- bot at once.
create or replace function public.telegram_set_bot(token text, username text) returns text
language plpgsql security definer set search_path = private, extensions as $$
declare
  saved private.telegram_bot%rowtype;
begin
  if btrim(token) !~ '^[0-9]+:[A-Za-z0-9_-]{20,}$' then
    raise exception 'That isn''t a bot token. Copy it from @BotFather: 123456789:AAH... (without "bot" in front)';
  end if;
  if btrim(username, ' @') !~ '^[A-Za-z0-9_]{5,32}$' then
    raise exception 'The bot''s username, like RatelyBot.';
  end if;
  update private.telegram_bot set bot_token = btrim(token), bot_username = btrim(username, ' @')
  where id returning * into saved;
  if saved.webhook_url is null then
    return 'Saved. Now set up the telegram-webhook function and open its address once (README, "Telegram alerts").';
  end if;
  perform net.http_post(
    url := 'https://api.telegram.org/bot' || saved.bot_token || '/setWebhook',
    body := jsonb_build_object('url', saved.webhook_url, 'secret_token', saved.webhook_secret,
                               'allowed_updates', jsonb_build_array('message', 'callback_query')));
  return 'Saved and connected.';
end;
$$;
revoke all on function public.telegram_set_bot(text, text) from public, anon, authenticated;

drop function if exists public.admin_telegram(boolean, int, boolean); -- (super admin: superadmin_alerts, in 007)


-- ─── the telegram-webhook function ─────────────────────────────────────────────────────────────────
-- Telegram → the telegram-webhook Edge Function (supabase/telegram-webhook) → here. Only that function may call
-- these (it holds Supabase's secret key); the website can't.

-- what the function needs to check a press or a message and answer Telegram (nothing until the bot is saved)
create or replace function public.telegram_webhook_settings()
returns table (bot_token text, webhook_secret text, webhook_url text)
language sql stable security definer set search_path = private as $$
  select bot_token, webhook_secret, webhook_url from private.telegram_bot where bot_token is not null
$$;

-- "/link CODE" in a chat: that chat now gets the code's shop's alerts. Answers the shop's name and stars, or no
-- row for a wrong or expired code.
create or replace function public.telegram_link_chat(code text, chat text, title text)
returns table (shop_name text, max_stars int)
language sql security definer set search_path = public, private as $$
  with linked as (
    update private.telegram_shops t
    set chat_id = chat, chat_title = left(title, 120), enabled = true, linked_at = now(), link_code = null,
        code_expires = null
    where t.link_code = upper(btrim(code)) and t.code_expires > now() and chat ~ '^-?[0-9]+$'
    returning t.shop_id, t.max_stars
  )
  select s.name, l.max_stars from linked l join public.shops s on s.id = l.shop_id
$$;

-- marks one rating as contacted, only from a chat that gets its branch's alerts, and changes nothing else. Answers
-- 'done', 'already' (marked before, e.g. on the website: not an error) or 'missing' (deleted since, or not this
-- chat's).
create or replace function public.telegram_mark_contacted(review uuid, chat text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.reviews;
begin
  select * into r from public.reviews v where v.id = review for update;
  if r.id is null or coalesce(chat, '') not in (select private.alert_chats(r.shop_id, r.branch_id)) then
    return 'missing';
  end if;
  if r.contacted then
    return 'already';
  end if;
  update public.reviews v set contacted = true where v.id = review;
  return 'done';
end;
$$;

-- the function's address, saved when its page is opened: telegram_set_bot() then connects a new bot by itself
create or replace function public.telegram_webhook_connected(url text) returns void
language sql security definer set search_path = private as $$
  update private.telegram_bot set webhook_url = url
  where id and url ~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?/functions/v1/telegram-webhook$'
$$;

revoke all on function public.telegram_webhook_settings(), public.telegram_link_chat(text, text, text),
  public.telegram_mark_contacted(uuid, text), public.telegram_webhook_connected(text) from public, anon, authenticated;
grant execute on function public.telegram_webhook_settings(), public.telegram_link_chat(text, text, text),
  public.telegram_mark_contacted(uuid, text), public.telegram_webhook_connected(text) to service_role;

-- a bot moved over from telegram.sql listened for button presses only: now also for "/link CODE"
do $$
declare
  b private.telegram_bot%rowtype;
begin
  select * into b from private.telegram_bot;
  if b.bot_token is not null and b.webhook_url is not null then
    perform net.http_post(
      url := 'https://api.telegram.org/bot' || b.bot_token || '/setWebhook',
      body := jsonb_build_object('url', b.webhook_url, 'secret_token', b.webhook_secret,
                                 'allowed_updates', jsonb_build_array('message', 'callback_query')));
  end if;
end;
$$;

commit;
