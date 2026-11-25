-- KampusMart: remove a whole shop (an admin, or the seller closing their own shop)
-- Run once in Supabase > SQL Editor (after rls-fixes.sql).
--
-- What it does, all at once (if any step fails, nothing changes):
--   1. Refuses if the shop still has unfinished orders (Pending, Confirmed, Ready for Pickup)
--   2. Deletes the shop's finished orders (Completed / Cancelled)
--   3. Deletes the shop's products
--   4. Deletes the shop
--   5. Turns the owner back into a normal buyer (they can apply to sell again)

create or replace function public.km_remove_shop(p_shop_id text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  -- The shop owner's user id
  v_owner text;
begin
  -- Find the shop's owner (and stop if the shop doesn't exist)
  select owner_id into v_owner from public.shops where id = p_shop_id;
  if not found then
    raise exception 'Shop not found';
  end if;

  -- Admins can remove any shop; sellers can only close their own
  if not (public.km_is_admin() or v_owner = public.km_my_user_id()) then
    raise exception 'You can only close your own shop';
  end if;

  -- Step 1: refuse while any order still needs the seller
  if exists (
    select 1 from public.orders
    where shop_id = p_shop_id and status in ('Pending', 'Confirmed', 'Ready for Pickup')
  ) then
    raise exception 'This shop still has unfinished orders. Complete or cancel them first.';
  end if;

  -- Steps 2 to 4: orders first, then products, then the shop
  delete from public.orders where shop_id = p_shop_id;
  delete from public.products where shop_id = p_shop_id;
  delete from public.shops where id = p_shop_id;

  -- Only demote sellers (never turn an admin into a buyer)
  update public.users
     set role = 'buyer', seller_status = 'none'
   where id = v_owner and role = 'seller';
end;
$$;

-- Let logged-in users call it (the check inside decides who's allowed)
grant execute on function public.km_remove_shop(text) to authenticated;
