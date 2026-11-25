-- KampusMart: suspended accounts
-- Run once in Supabase > SQL Editor (after rls-fixes.sql and stock-fix.sql).
--
-- A suspended person can still log in and browse, but the database refuses to let them:
--   - add or edit products
--   - place orders
--   - apply to become a seller
-- Only admins can suspend or unsuspend someone.

-- 1) The new "suspended" column (everyone starts not suspended)
alter table public.users add column if not exists suspended boolean not null default false;

-- 2) Helper: is the logged-in person suspended?
create or replace function public.km_is_suspended()
returns boolean
language sql stable security definer set search_path = public
as $$
  -- coalesce(..., false): if the person isn't found, treat them as not suspended
  select coalesce((select suspended from public.users where id = public.km_my_user_id()), false)
$$;

-- 3) "Restrictive" rules are added ON TOP of the existing ones: both must pass.
drop policy if exists "Suspended users can't add products" on public.products;
create policy "Suspended users can't add products" on public.products
  as restrictive for insert with check (not public.km_is_suspended());

drop policy if exists "Suspended users can't edit products" on public.products;
create policy "Suspended users can't edit products" on public.products
  as restrictive for update using (not public.km_is_suspended());

drop policy if exists "Suspended users can't order" on public.orders;
create policy "Suspended users can't order" on public.orders
  as restrictive for insert with check (not public.km_is_suspended());

-- 4) Checkout also takes stock through km_take_stock, so check there too.
--    It also stops sellers from ordering from their own shop.
-- Same as stock-fix.sql's version, plus the suspended and own-shop checks
create or replace function public.km_take_stock(p_product_id text, p_qty int)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Please log in first';
  end if;
  if public.km_is_suspended() then
    raise exception 'Your account is suspended, so you can''t place orders right now.';
  end if;
  -- Is this product from a shop the buyer owns?
  if exists (
    select 1 from public.products p join public.shops s on s.id = p.shop_id
     where p.id = p_product_id and s.owner_id = public.km_my_user_id()
  ) then
    raise exception 'You can''t order from your own shop.';
  end if;
  if p_qty is null or p_qty <= 0 then
    raise exception 'Quantity must be at least 1';
  end if;

  -- Take the stock only if there's enough (one statement, so two buyers can't both get the last one)
  update public.products
     set stock = stock - p_qty
   where id = p_product_id
     and status = 'approved'
     and stock >= p_qty;

  return found;
end;
$$;

-- 5) Users can't unsuspend themselves, and suspended users can't apply to sell
-- Replaces the older version from rls-fixes.sql with two extra checks (suspended, and suspended + applying)
create or replace function public.km_protect_role()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;
  if public.km_is_admin() then
    return new;
  end if;
  if new.role is distinct from old.role then
    raise exception 'Only admins can change roles';
  end if;
  if new.suspended is distinct from old.suspended then
    raise exception 'Only admins can suspend or unsuspend accounts';
  end if;
  if new.seller_status is distinct from old.seller_status and new.seller_status <> 'pending' then
    raise exception 'Only admins can approve or reject sellers';
  end if;
  if new.seller_status is distinct from old.seller_status and old.suspended then
    raise exception 'Your account is suspended, so you can''t apply to sell right now.';
  end if;
  return new;
end;
$$;
