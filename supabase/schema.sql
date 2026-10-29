
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  overall int not null check (overall between 1 and 5),
  coffee int check (coffee between 1 and 5),
  speed int check (speed between 1 and 5),
  staff int check (staff between 1 and 5),
  comment text check (char_length(comment) <= 1000),
  contact_name text check (char_length(contact_name) <= 80),
  contact_phone text check (char_length(contact_phone) <= 30),
  contacted boolean not null default false
);

alter table public.reviews enable row level security;

create policy "customers can submit" on public.reviews
  for insert to anon, authenticated with check (contacted = false);

create policy "owner can read" on public.reviews
  for select to authenticated using (true);
create policy "owner can update" on public.reviews
  for update to authenticated using (true) with check (true);
create policy "owner can delete" on public.reviews
  for delete to authenticated using (true);

-- Live calendar (optional): push new reviews to the dashboard the moment they arrive.
-- Without it the calendar still checks for new reviews every minute.
alter publication supabase_realtime add table public.reviews;
