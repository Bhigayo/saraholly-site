-- Saraholly orders. Run this once in Supabase: SQL Editor > New query > paste > Run.

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  created_at timestamptz not null default now(),
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 30),
  email text check (email is null or char_length(email) <= 200),
  fulfilment text not null check (fulfilment in ('collect', 'delivery')),
  address text check (address is null or char_length(address) <= 500),
  notes text check (notes is null or char_length(notes) <= 1000),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50),
  item_count int not null default 0,
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'paid', 'ready', 'completed', 'cancelled'))
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- Who can see and manage orders: add her email (and yours) here.
create table if not exists public.admins (
  email text primary key
);
-- insert into public.admins (email) values ('her-email@example.com'), ('abdulmalikayomide40@gmail.com');

alter table public.orders enable row level security;
alter table public.admins enable row level security;

-- Checks the signed-in user's email against the admins list.
-- security definer lets it read admins even though the website can't.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where lower(a.email) = lower(auth.jwt() ->> 'email'));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Customers (not signed in) can place a new order, nothing else.
drop policy if exists "customers can place orders" on public.orders;
create policy "customers can place orders" on public.orders
  for insert to anon
  with check (status = 'new');

-- Only listed admins can read and update orders.
drop policy if exists "admins read orders" on public.orders;
create policy "admins read orders" on public.orders
  for select to authenticated
  using (public.is_admin());

drop policy if exists "admins update orders" on public.orders;
create policy "admins update orders" on public.orders
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No one can read the admins list from the website.
-- (No policies on public.admins = no access through the API.)

-- Live updates for the dashboard
alter publication supabase_realtime add table public.orders;
