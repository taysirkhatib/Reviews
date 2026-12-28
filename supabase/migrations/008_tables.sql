-- RATELY 008: LIVE TABLES
-- A QR code on every table, and the shop's own floor in its dashboard: a table lights up when its guests rate.
-- Run after 007. One transaction: if any step fails, nothing changes. Safe to run again.
--
--   whether a shop has it, and in which design     site_settings "tables" { on, design }: only super admin changes it (005)
--   the floor of each branch                       site_settings "floor:<branch id>": super admin, the owner and that branch's manager draw it
--                                                  (src/floor/floor.js says what is in it). A setting like the others, so the
--                                                  backups, the restores and the activity log have it too. A deleted branch
--                                                  leaves its floor, for when the branch is restored.
--   the table a rating came from                   reviews.table_code (in its QR code) and table_name (as it was called then)
--
-- TRY IT (SQL Editor): the tables of every shop
--   select b.name, jsonb_path_query(st.value, '$.items[*] ? (@.kind == "table").name') as table_name
--   from public.site_settings st join public.branches b on st.key = 'floor:' || b.id;

begin;

-- ════ THE FLOORS ══════════════════════════════════════════════════════════════════════════════════════
-- a big shop's floor needs more room than the other settings
alter table public.site_settings drop constraint if exists site_settings_value_check;
alter table public.site_settings add constraint site_settings_value_check
  check (pg_column_size(value) <= case when key like 'floor:%' then 100000 else 20000 end);

-- Saves the floor of a branch, whoever drew it (the functions below check who).
--   seen   updated_at of the floor the page started from (null: there was none): a floor somebody else saved meanwhile isn't
--          overwritten
-- → { "at": … } | { "conflict": true }
create or replace function private.store_floor(the_shop uuid, branch uuid, floor jsonb, seen timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  the_key text := 'floor:' || branch;
  now_at timestamptz;
begin
  if jsonb_typeof(floor -> 'items') is distinct from 'array' or jsonb_array_length(floor -> 'items') > 400
     or exists (select 1 from jsonb_array_elements(floor -> 'items') i(v)
                where i.v ->> 'kind' = 'table' and coalesce(i.v ->> 'code', '') !~ '^[a-z0-9]{4,12}$')
     or exists (select 1 from jsonb_array_elements(floor -> 'items') i(v)
                where i.v ->> 'kind' = 'table' group by i.v ->> 'code' having count(*) > 1) then
    raise exception 'This floor can''t be saved.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(3, hashtext(the_key)); -- (two first saves at once: the second waits)
  select st.updated_at into now_at from public.site_settings st where st.shop_id = the_shop and st.key = the_key;
  if now_at is distinct from seen then
    return jsonb_build_object('conflict', true);
  end if;
  insert into public.site_settings (shop_id, key, value) values (the_shop, the_key, floor)
  on conflict (shop_id, key) do update set value = excluded.value;
  return jsonb_build_object('at', (select st.updated_at from public.site_settings st where st.shop_id = the_shop and st.key = the_key));
end;
$$;
revoke all on function private.store_floor(uuid, uuid, jsonb, timestamptz) from public, anon, authenticated;

-- In the shop's dashboard: the owner, the branch's manager, or a custom login with Tables, while the shop has Tables
create or replace function public.save_floor(branch uuid, floor jsonb, seen timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  the_shop uuid := public.app_shop();
begin
  if not public.can_open('tables') or not public.can_see_branch(branch) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.site_settings st where st.shop_id = the_shop and st.key = 'tables' and st.value ->> 'on' = 'true') then
    raise exception 'Tables is off for this shop.' using errcode = '42501';
  end if;
  return private.store_floor(the_shop, branch, floor, seen);
end;
$$;
revoke all on function public.save_floor(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.save_floor(uuid, jsonb, timestamptz) to authenticated;

-- In super admin (a shop > Tables): any branch, before Tables is switched on too, so a shop gets its floor ready made. The
-- line in the activity log comes from the trigger on site_settings (005).
-- → { floor (null: none yet), at }
create or replace function public.superadmin_floor(branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('view');
  return coalesce((select jsonb_build_object('floor', st.value, 'at', st.updated_at) from public.site_settings st
                   where st.key = 'floor:' || superadmin_floor.branch), '{"floor": null, "at": null}');
end;
$$;
create or replace function public.superadmin_save_floor(branch uuid, floor jsonb, seen timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  the_shop uuid := (select b.shop_id from public.branches b where b.id = superadmin_save_floor.branch);
begin
  perform private.need();
  if the_shop is null then
    raise exception 'This branch no longer exists.';
  end if;
  perform private.the_shop(the_shop);
  return private.store_floor(the_shop, branch, floor, seen);
end;
$$;
revoke all on function public.superadmin_floor(uuid), public.superadmin_save_floor(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.superadmin_floor(uuid), public.superadmin_save_floor(uuid, jsonb, timestamptz) to authenticated;


-- ════ THE TABLE OF A RATING ═══════════════════════════════════════════════════════════════════════════
alter table public.reviews add column if not exists table_code text check (char_length(table_code) <= 12);
alter table public.reviews add column if not exists table_name text check (char_length(table_name) <= 40);
create index if not exists reviews_tables_idx on public.reviews (branch_id, created_at desc) where table_code is not null;

-- the name of a table: "Table 5", or as the shop calls it (titleOf in src/floor/floor.js says the same); null = no such table
create or replace function private.table_title(the_shop uuid, branch uuid, code text) returns text
language sql stable security definer set search_path = '' as $$
  select left(case when btrim(i.v ->> 'name') ~ '^[0-9]+$' then 'Table ' || btrim(i.v ->> 'name')
                   else coalesce(nullif(btrim(i.v ->> 'name'), ''), 'Table') end, 40)
  from public.site_settings st, jsonb_array_elements(st.value -> 'items') i(v)
  where st.shop_id = the_shop and st.key = 'floor:' || branch and i.v ->> 'kind' = 'table' and i.v ->> 'code' = table_title.code
  limit 1
$$;
revoke all on function private.table_title(uuid, uuid, text) from public, anon, authenticated;

-- A new rating keeps its table only when the branch has it now (the code of a table that is gone, or a made-up one, is left
-- out: the rating itself always counts). Runs after reviews_limits, which files the rating under its shop and branch.
create or replace function private.review_table() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.table_code := lower(btrim(new.table_code));
  new.table_name := private.table_title(new.shop_id, new.branch_id, new.table_code);
  if new.table_name is null then
    new.table_code := null;
  end if;
  return new;
end;
$$;
revoke all on function private.review_table() from public, anon, authenticated;
drop trigger if exists reviews_table on public.reviews;
create trigger reviews_table before insert on public.reviews
  for each row when ((new.table_code is not null or new.table_name is not null) and current_setting('rately.restoring', true) is distinct from 'on')
  execute function private.review_table();

-- the rating page opened from a table's QR code (?table=<code>): the table's name to show, or null
create or replace function public.table_for_rating(shop_slug text, branch_code text, table_code text) returns text
language sql stable security definer set search_path = '' as $$
  select private.table_title(s.id, b.id, lower(btrim(table_for_rating.table_code)))
  from public.shops s join public.branches b on b.shop_id = s.id
  where s.slug = lower(btrim(shop_slug))
    and case when nullif(btrim(branch_code), '') is null then b.is_default else b.code = lower(btrim(branch_code)) end
$$;
revoke all on function public.table_for_rating(text, text, text) from public;
grant execute on function public.table_for_rating(text, text, text) to anon, authenticated;


-- ════ THE LIVE PAGE ═══════════════════════════════════════════════════════════════════════════════════
-- What the dashboard's Tables tab shows of one branch. It runs as the person signed in, so the row rules decide what they see.
--   now    the database's clock (a computer in a shop can be minutes off)
--   rows   the ratings from tables since from_at, newest first
--   week   since week_from, for each table: { code, n ratings, sum and answers of its stars }
create or replace function public.dashboard_tables(branch uuid, from_at timestamptz, week_from timestamptz, questions text[] default '{}') returns jsonb
language sql stable security invoker set search_path = public as $$
  select public.open_page('tables');
  select jsonb_build_object(
    'now', clock_timestamp(),
    'rows', (select coalesce(jsonb_agg(to_jsonb(r) - array['device_id', 'shop_id', 'contact_name', 'contact_phone', 'answers', 'order_details'] order by r.created_at desc, r.id desc), '[]')
      from (select v.* from public.reviews v
            where v.branch_id = dashboard_tables.branch and v.table_code is not null and v.created_at >= from_at
            order by v.created_at desc, v.id desc limit 1000) r),
    'week', (select coalesce(jsonb_agg(jsonb_build_object('code', w.table_code, 'n', w.n, 'sum', w.stars, 'answers', w.answers)), '[]')
      from (select v.table_code, count(*) as n,
              sum(case when a.answers > 0 then a.stars else v.overall end) as stars, sum(case when a.answers > 0 then a.answers else 1 end) as answers
            from public.reviews v
            cross join lateral (select coalesce(sum(e.value::int), 0) as stars, count(*) as answers from jsonb_each_text(to_jsonb(v)) e
                                where e.key = any (questions) and e.value ~ '^[1-5]$') a
            where v.branch_id = dashboard_tables.branch and v.table_code is not null and v.created_at >= week_from
            group by v.table_code) w))
$$;
revoke all on function public.dashboard_tables(uuid, timestamptz, timestamptz, text[]) from public, anon;
grant execute on function public.dashboard_tables(uuid, timestamptz, timestamptz, text[]) to authenticated;

commit;
