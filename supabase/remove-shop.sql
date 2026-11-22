-- KampusMart: let admins remove a whole shop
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
  v_owner text;
begin
  if not public.km_is_admin() then
    raise exception 'Only admins can remove shops';
  end if;

  select owner_id into v_owner from public.shops where id = p_shop_id;
  if not found then
    raise exception 'Shop not found';
  end if;

  if exists (
    select 1 from public.orders
    where shop_id = p_shop_id and status in ('Pending', 'Confirmed', 'Ready for Pickup')
  ) then
    raise exception 'This shop still has unfinished orders. Complete or cancel them first.';
  end if;

  delete from public.orders where shop_id = p_shop_id;
  delete from public.products where shop_id = p_shop_id;
  delete from public.shops where id = p_shop_id;

  -- Only demote sellers (never turn an admin into a buyer)
  update public.users
     set role = 'buyer', seller_status = 'none'
   where id = v_owner and role = 'seller';
end;
$$;

grant execute on function public.km_remove_shop(text) to authenticated;
