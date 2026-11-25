-- KampusMart: missing RLS rules
-- Paste ALL of this into Supabase > SQL Editor > New query, then click Run.
-- It only ADDS rules (safe to run again). It does not delete data or the original rules.
-- Already run on our project on 2026-11-21.

-- 1) Helpers: find the logged-in person's row in "users" (same way the app does: auth_id or email)
create or replace function public.km_my_user_id()
returns text
language sql stable security definer set search_path = public
as $$
  -- auth.uid() = the logged-in Supabase (Google) account; match it to our users row by auth_id or email
  select id from public.users
  where auth_id::text = auth.uid()::text
     or email = auth.jwt() ->> 'email'
  limit 1
$$;

-- true if the logged-in person is an admin (used by the admin rules below)
create or replace function public.km_is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = public.km_my_user_id() and role = 'admin'
  )
$$;

-- 2) SHOPS: admins can create and manage shops (fixes "Approve seller")
drop policy if exists "Admins manage shops" on public.shops;
create policy "Admins manage shops" on public.shops
  -- using = which rows they can see/change, with check = what the row must look like after the change
  for all using (public.km_is_admin()) with check (public.km_is_admin());

-- 3) PRODUCTS: admins can approve and remove listings
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
  for all using (public.km_is_admin()) with check (public.km_is_admin());

-- 4) ORDERS
-- Admins see every order
drop policy if exists "Admins view all orders" on public.orders;
create policy "Admins view all orders" on public.orders
  for select using (public.km_is_admin());

-- Sellers see their own shop's orders
drop policy if exists "Sellers view shop orders" on public.orders;
create policy "Sellers view shop orders" on public.orders
  for select using (
    shop_id in (select id from public.shops where owner_id = public.km_my_user_id())
  );

-- Sellers can Accept / Mark as ready / Complete their own shop's orders
drop policy if exists "Sellers update shop orders" on public.orders;
create policy "Sellers update shop orders" on public.orders
  for update using (
    shop_id in (select id from public.shops where owner_id = public.km_my_user_id())
  ) with check (
    shop_id in (select id from public.shops where owner_id = public.km_my_user_id())
  );

-- Buyers can cancel their own order (only cancel, nothing else)
drop policy if exists "Buyers cancel own orders" on public.orders;
create policy "Buyers cancel own orders" on public.orders
  for update using (buyer_id = public.km_my_user_id())
  with check (buyer_id = public.km_my_user_id() and status = 'Cancelled');

-- 5) USERS: nobody can make themselves a seller or admin
-- (a user may only set their own seller_status to 'pending' when applying to sell)
create or replace function public.km_protect_role()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  -- The database's own admin accounts (e.g. running SQL in the dashboard) are always allowed
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;
  if public.km_is_admin() then
    return new;
  end if;
  -- Only admins may change a role
  if new.role is distinct from old.role then
    raise exception 'Only admins can change roles';
  end if;
  -- Users may only move their own seller_status to 'pending' (applying); approving/rejecting is for admins.
  -- Note: supabase/security-hardening.sql replaces this with stronger guard triggers
  if new.seller_status is distinct from old.seller_status and new.seller_status <> 'pending' then
    raise exception 'Only admins can approve or reject sellers';
  end if;
  return new;
end;
$$;

-- Run the check above before every update to a users row
drop trigger if exists km_protect_role on public.users;
create trigger km_protect_role
  before update on public.users
  for each row execute function public.km_protect_role();
