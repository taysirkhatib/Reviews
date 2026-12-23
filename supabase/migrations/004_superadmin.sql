-- RATELY 004: THE SUPER ADMIN SITE (admin.rately.com)
-- The main branch every new shop starts with, the payments recorded by hand and the list of every shop. Run after
-- 001, 002 and 003. One transaction: if any step fails, nothing changes. Safe to run again.

begin;

-- ════ A NEW SHOP ═════════════════════════════════════════════════════════════════════════════════════
-- starts with its main branch: the one its plain address (<slug>.rately.com, no ?branch=) rates. Rename it in Settings.
create or replace function public.shop_main_branch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.branches (shop_id, code, name, is_default) values (new.id, 'main', 'Main branch', true);
  return new;
end;
$$;
revoke all on function public.shop_main_branch() from public, anon, authenticated;
drop trigger if exists shop_main_branch on public.shops;
create trigger shop_main_branch after insert on public.shops for each row execute function public.shop_main_branch();


-- ════ PAYMENTS ════════════════════════════════════════════════════════════════════════════════════════
--   paid_on  the day the money came in
--   method   cash | whish | omt | bank | card | other
--   amount   in US dollars (optional)
--   until    the last day it pays for: the shop's paid_until moves there
create table if not exists public.shop_payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  paid_on date not null,
  method text not null check (method in ('cash', 'whish', 'omt', 'bank', 'card', 'other')),
  amount numeric(10, 2) check (amount >= 0),
  until date not null,
  note text check (char_length(note) <= 300)
);
create index if not exists shop_payments_shop_idx on public.shop_payments (shop_id, paid_on desc);
alter table public.shop_payments enable row level security;
revoke all on public.shop_payments from anon, authenticated;
grant select on public.shop_payments to authenticated;
drop policy if exists "super admin reads payments" on public.shop_payments;
create policy "super admin reads payments" on public.shop_payments
  for select to authenticated using ((select public.is_superadmin()));

-- Records a payment and moves the shop's paid_until to the last day it pays for.
create or replace function public.superadmin_record_payment(pay_shop uuid, pay_day date, pay_method text,
                                                            pay_until date, pay_amount numeric default null,
                                                            pay_note text default null)
returns public.shop_payments
language plpgsql security definer set search_path = public as $$
declare
  payment public.shop_payments;
begin
  if not public.is_superadmin() then
    raise exception 'Only the super admin can record payments.' using errcode = '42501';
  end if;
  if pay_until < pay_day then
    raise exception 'The paid-until day is before the payment.';
  end if;
  update public.shops set paid_until = pay_until where id = pay_shop;
  if not found then
    raise exception 'No shop with the id %.', pay_shop;
  end if;
  insert into public.shop_payments (shop_id, paid_on, method, amount, until, note)
  values (pay_shop, pay_day, pay_method, pay_amount, pay_until, nullif(btrim(pay_note), ''))
  returning * into payment;
  return payment;
end;
$$;
revoke all on function public.superadmin_record_payment(uuid, date, text, date, numeric, text) from public, anon;
grant execute on function public.superadmin_record_payment(uuid, date, text, date, numeric, text) to authenticated;


-- ════ EVERY SHOP AT ONCE ══════════════════════════════════════════════════════════════════════════════
-- The Overview: each shop with its open branches, owner logins, ratings in the last 30 days and the 30 before, its
-- 30-day average and the AI reports written this month.
drop function if exists public.superadmin_shops();
create function public.superadmin_shops()
returns table (id uuid, slug text, name text, business_type text, status text, paid_until date, created_at timestamptz,
               country_code text, time_zone text, notes text, branches int, owners int, ratings_30d int, ratings_before int,
               average_30d numeric, ai_reports_month int)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_superadmin() then
    raise exception 'Only the super admin can see the shops.' using errcode = '42501';
  end if;
  return query
    select s.id, s.slug, s.name, s.business_type, s.status, s.paid_until, s.created_at, s.country_code, s.time_zone, s.notes,
           (select count(*)::int from public.branches b where b.shop_id = s.id and b.active),
           (select count(*)::int from auth.users u
            where u.raw_app_meta_data ->> 'shop_id' = s.id::text and u.raw_app_meta_data ->> 'role' = 'owner'),
           coalesce(r.recent, 0)::int, coalesce(r.earlier, 0)::int, r.average,
           (select count(*)::int from public.ai_reports a
            where a.shop_id = s.id and a.report is not null and a.created_at >= date_trunc('month', now()))
    from public.shops s
    left join lateral (
      select count(*) filter (where v.created_at > now() - interval '30 days') as recent,
             count(*) filter (where v.created_at <= now() - interval '30 days') as earlier,
             round((avg(v.overall) filter (where v.created_at > now() - interval '30 days'))::numeric, 1) as average
      from public.reviews v where v.shop_id = s.id and v.created_at > now() - interval '60 days'
    ) r on true
    order by s.created_at;
end;
$$;
revoke all on function public.superadmin_shops() from public, anon;
grant execute on function public.superadmin_shops() to authenticated;

commit;
