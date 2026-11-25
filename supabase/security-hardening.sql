-- KampusMart: security hardening
-- Run once in Supabase > SQL Editor, AFTER all the other .sql files. Safe to run again.
--
-- Why: the website hides buttons people shouldn't use, but anyone can skip the website and send
-- requests straight to Supabase with the public key. These checks run inside the database on every
-- change, so they can't be skipped.
--
-- It also fixes a bug in km_protect_role (rls-fixes.sql / suspend-accounts.sql). That function was
-- "security definer", so inside it current_user was always the owner (postgres) and its first check
-- let EVERY change through. Anyone could make themselves an admin through the API.
--
-- The checks below are "security invoker": current_user is really the person making the change.
-- Changes made inside our own database functions (km_cancel_order, km_take_stock, km_remove_shop)
-- run as the owner, so they still work.
--
-- If something breaks, the last section has the lines to undo this file.

-- Reports need this column (also in report-expiry.sql)
alter table public.reports add column if not exists resolved_at timestamptz;

-- Helper functions used by the checks below

-- true for the database itself (SQL Editor, our own functions) and for admins
create or replace function public.km_is_trusted()
returns boolean
language sql stable security invoker set search_path = public
as $$
  select current_user in ('postgres', 'supabase_admin', 'service_role') or public.km_is_admin()
$$;

-- does the logged-in person own this shop? (reads shops even if they can't)
create or replace function public.km_owns_shop(p_shop_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.shops where id = p_shop_id and owner_id = public.km_my_user_id())
$$;

-- is this email already used by another account? (sees every account, unlike the person asking)
create or replace function public.km_email_taken(p_email text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.users where lower(email) = lower(p_email))
$$;

-- may the logged-in person see this account? Yourself, admins see everyone,
-- and sellers see the buyers who ordered from their shop (to arrange pickups).
create or replace function public.km_can_see_user(p_user_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select p_user_id = public.km_my_user_id()
      or public.km_is_admin()
      or exists (
        select 1 from public.orders o join public.shops s on s.id = o.shop_id
         where o.buyer_id = p_user_id and s.owner_id = public.km_my_user_id()
      )
$$;

-- one product's real price, name and shop, for checking new orders
create or replace function public.km_product_for_order(p_id text)
returns setof public.products
language sql stable security definer set search_path = public
as $$
  select * from public.products where id = p_id
$$;

-- Users: who can create, change or read accounts

-- Runs before every new, changed or deleted account (the trigger is below)
create or replace function public.km_guard_users()
returns trigger
language plpgsql security invoker set search_path = public
as $$
begin
  -- Admins and the database itself skip all checks. coalesce(new, old) returns the row (old for deletes)
  if public.km_is_trusted() then
    return coalesce(new, old);
  end if;

  if tg_op = 'DELETE' then
    raise exception 'Only admins can delete accounts.';
  end if;

  if tg_op = 'INSERT' then
    -- A new profile must belong to the Google account that is signed in
    if auth.uid() is null then
      raise exception 'Please sign in with Google first.';
    end if;
    if lower(new.email) is distinct from lower(auth.jwt() ->> 'email') then
      raise exception 'Your account email must be the email of your Google account.';
    end if;
    if public.km_email_taken(new.email) then
      raise exception 'An account already uses this email.';
    end if;
    -- Force safe starting values, whatever the browser sent: tied to this Google login, a plain buyer, no ID photo
    new.auth_id := auth.uid();
    new.role := 'buyer';
    new.seller_status := 'none';
    new.suspended := false;
    new.student_id_photo := null;
    return new;
  end if;

  -- UPDATE: only your own account, and never the fields that decide who you are or what you can do
  if old.id is distinct from public.km_my_user_id() then
    raise exception 'You can only change your own account.';
  end if;
  if new.id is distinct from old.id
     or new.auth_id is distinct from old.auth_id
     or lower(new.email) is distinct from lower(old.email) then
    raise exception 'Your account id and email can''t be changed.';
  end if;
  if new.role is distinct from old.role then
    raise exception 'Only admins can change roles.';
  end if;
  if new.suspended is distinct from old.suspended then
    raise exception 'Only admins can suspend or unsuspend accounts.';
  end if;
  if new.seller_status is distinct from old.seller_status then
    if new.seller_status <> 'pending' then
      raise exception 'Only admins can approve or reject sellers.';
    end if;
    if old.suspended then
      raise exception 'Your account is suspended, so you can''t apply to sell right now.';
    end if;
  end if;
  return new;
end;
$$;

-- The old trigger let everything through (see the note at the top); this one replaces it
drop trigger if exists km_protect_role on public.users;
drop trigger if exists km_guard_users on public.users;
create trigger km_guard_users
  before insert or update or delete on public.users
  for each row execute function public.km_guard_users();

-- Who can read accounts (emails, mobile numbers): only the people above, never logged-out visitors.
-- "restrictive" = it must pass ON TOP of the existing rules, so this can only narrow access.
drop policy if exists "Only see yourself, your buyers, or everyone if admin" on public.users;
create policy "Only see yourself, your buyers, or everyone if admin" on public.users
  as restrictive for select
  using (public.km_can_see_user(id) or auth_id::text = auth.uid()::text);

-- Products: sellers manage only their own listings

-- Runs before every new, changed or deleted product
create or replace function public.km_guard_products()
returns trigger
language plpgsql security invoker set search_path = public
as $$
begin
  if public.km_is_trusted() then
    return coalesce(new, old);
  end if;

  if tg_op = 'DELETE' then
    raise exception 'Products can''t be deleted. Remove the listing instead.';
  end if;

  if not public.km_owns_shop(new.shop_id) then
    raise exception 'You can only list products in your own shop.';
  end if;

  if tg_op = 'INSERT' then
    new.status := 'pending';  -- every new listing waits for an admin
    return new;
  end if;

  -- Editing: the product must stay in the same shop
  if new.id is distinct from old.id or new.shop_id is distinct from old.shop_id then
    raise exception 'A product can''t be moved to another shop.';
  end if;
  -- Sellers may take their own listing down, but can't approve it or bring back one an admin removed
  if new.status is distinct from old.status then
    if old.status = 'removed' then
      raise exception 'This listing was removed. Only an admin can restore it.';
    end if;
    if new.status <> 'removed' then
      raise exception 'Only admins can approve listings.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists km_guard_products on public.products;
create trigger km_guard_products
  before insert or update or delete on public.products
  for each row execute function public.km_guard_products();

-- Orders: real prices, and status moves one step at a time

-- Runs before every new, changed or deleted order
create or replace function public.km_guard_orders()
returns trigger
language plpgsql security invoker set search_path = public
as $$
declare
  -- item/p/qty = one item while looping; fixed = the items with real prices; sum_total = the real total
  item jsonb;
  p public.products%rowtype;
  qty int;
  fixed jsonb := '[]'::jsonb;
  sum_total numeric := 0;
begin
  if public.km_is_trusted() then
    return coalesce(new, old);
  end if;

  if tg_op = 'DELETE' then
    raise exception 'Orders can''t be deleted.';
  end if;

  if tg_op = 'INSERT' then
    -- New order: must be for yourself, and always starts as Pending
    if new.buyer_id is distinct from public.km_my_user_id() then
      raise exception 'You can only place orders for yourself.';
    end if;
    new.status := 'Pending';
    -- Use the real prices from the products table, not whatever the browser sent
    for item in select * from jsonb_array_elements(new.items) loop
      select * into p from public.km_product_for_order(item ->> 'productId');
      if not found or p.shop_id is distinct from new.shop_id then
        raise exception 'An item in your order isn''t available.';
      end if;
      qty := (item ->> 'quantity')::int;
      if qty is null or qty <= 0 then
        raise exception 'Quantity must be at least 1.';
      end if;
      -- Copy the item with the real price and name from the products table
      fixed := fixed || jsonb_build_array(item || jsonb_build_object('price', p.price, 'name', p.name));
      sum_total := sum_total + p.price * qty;
    end loop;
    -- Save the corrected items and total
    new.items := fixed;
    new.total := sum_total;
    return new;
  end if;

  -- UPDATE: only the status may change, by the shop's seller, one step at a time
  -- to_jsonb(row) - 'status' = every column except status; if any of those changed, refuse
  if (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status') then
    raise exception 'Only the order status can be changed.';
  end if;
  -- Status didn't change: nothing to check
  if new.status is not distinct from old.status then
    return new;
  end if;
  if not public.km_owns_shop(old.shop_id) then
    raise exception 'Only the seller can update this order.';
  end if;
  -- Allowed moves: Pending -> Confirmed -> Ready for Pickup -> Completed
  if not (
    (old.status = 'Pending' and new.status = 'Confirmed')
    or (old.status = 'Confirmed' and new.status = 'Ready for Pickup')
    or (old.status = 'Ready for Pickup' and new.status = 'Completed')
  ) then
    -- Cancelling goes through km_cancel_order, which also puts the stock back
    raise exception 'Orders move one step at a time. To cancel, use the Cancel or Decline button.';
  end if;
  return new;
end;
$$;

drop trigger if exists km_guard_orders on public.orders;
create trigger km_guard_orders
  before insert or update or delete on public.orders
  for each row execute function public.km_guard_orders();

-- Shops: only the owner can edit their shop

-- Runs before every new, changed or deleted shop
create or replace function public.km_guard_shops()
returns trigger
language plpgsql security invoker set search_path = public
as $$
begin
  if public.km_is_trusted() then
    return coalesce(new, old);
  end if;
  if tg_op = 'INSERT' then
    raise exception 'Shops are created when an admin approves a seller.';
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Use Close my shop instead.';
  end if;
  if not public.km_owns_shop(old.id) then
    raise exception 'You can only change your own shop.';
  end if;
  if new.id is distinct from old.id or new.owner_id is distinct from old.owner_id then
    raise exception 'A shop''s owner can''t be changed.';
  end if;
  return new;
end;
$$;

drop trigger if exists km_guard_shops on public.shops;
create trigger km_guard_shops
  before insert or update or delete on public.shops
  for each row execute function public.km_guard_shops();

-- Reports: buyers can send, only admins can change

-- Runs before every new, changed or deleted report
create or replace function public.km_guard_reports()
returns trigger
language plpgsql security invoker set search_path = public
as $$
begin
  if public.km_is_trusted() then
    return coalesce(new, old);
  end if;
  -- Buyers can only send new reports; resolving them is for admins
  if tg_op <> 'INSERT' then
    raise exception 'Only admins can change reports.';
  end if;
  if public.km_my_user_id() is null then
    raise exception 'Please log in to send a report.';
  end if;
  -- The reporter is always the logged-in person, and new reports always start open
  new.reporter_id := public.km_my_user_id();
  new.status := 'open';
  new.resolved_at := null;
  return new;
end;
$$;

drop trigger if exists km_guard_reports on public.reports;
create trigger km_guard_reports
  before insert or update or delete on public.reports
  for each row execute function public.km_guard_reports();

-- Announcements: admins only

-- Only admins (and the database itself) may touch announcements
create or replace function public.km_guard_announcements()
returns trigger
language plpgsql security invoker set search_path = public
as $$
begin
  if not public.km_is_trusted() then
    raise exception 'Only admins can post or delete announcements.';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists km_guard_announcements on public.announcements;
create trigger km_guard_announcements
  before insert or update or delete on public.announcements
  for each row execute function public.km_guard_announcements();

-- Check that it worked
-- Shows every table, whether Row Level Security is ON, and its rules.
-- Every table should say rls_on = true. Send a screenshot of this result to check the rules.
select c.relname as table_name, c.relrowsecurity as rls_on, p.policyname, p.cmd, p.roles::text, p.qual, p.with_check
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  left join pg_policies p on p.schemaname = 'public' and p.tablename = c.relname
 where n.nspname = 'public' and c.relkind = 'r'
 order by 1, 3;

-- Undo (only if something breaks)
-- Remove the -- in front of these lines and run them to switch the checks off again
-- drop policy if exists "Only see yourself, your buyers, or everyone if admin" on public.users;
-- drop trigger if exists km_guard_users on public.users;
-- drop trigger if exists km_guard_products on public.products;
-- drop trigger if exists km_guard_orders on public.orders;
-- drop trigger if exists km_guard_shops on public.shops;
-- drop trigger if exists km_guard_reports on public.reports;
-- drop trigger if exists km_guard_announcements on public.announcements;
