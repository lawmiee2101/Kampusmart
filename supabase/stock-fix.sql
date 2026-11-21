-- KampusMart: stock changes for checkout and cancelling
-- Run once in Supabase > SQL Editor (after rls-fixes.sql).
--
-- Why: RLS only lets sellers edit their own products, so a buyer's checkout
-- could not lower the stock. These two functions do it safely on the server.

-- Checkout: take stock for one product. Returns false if there isn't enough.
create or replace function public.km_take_stock(p_product_id text, p_qty int)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Please log in first';
  end if;
  if p_qty is null or p_qty <= 0 then
    raise exception 'Quantity must be at least 1';
  end if;

  update public.products
     set stock = stock - p_qty
   where id = p_product_id
     and status = 'approved'
     and stock >= p_qty;

  return found;
end;
$$;

-- Cancel an order and put its items back in stock.
-- Allowed for the buyer, the shop's seller, or an admin.
create or replace function public.km_cancel_order(p_order_id text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  o public.orders%rowtype;
  item jsonb;
  me text := public.km_my_user_id();
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;

  if not (
    o.buyer_id = me
    or o.shop_id in (select id from public.shops where owner_id = me)
    or public.km_is_admin()
  ) then
    raise exception 'You can''t cancel this order';
  end if;

  if o.status in ('Cancelled', 'Completed') then
    raise exception 'This order can''t be cancelled anymore';
  end if;

  for item in select * from jsonb_array_elements(o.items) loop
    update public.products
       set stock = stock + (item ->> 'quantity')::int
     where id = item ->> 'productId';
  end loop;

  update public.orders set status = 'Cancelled' where id = p_order_id;
end;
$$;

grant execute on function public.km_take_stock(text, int) to authenticated;
grant execute on function public.km_cancel_order(text) to authenticated;
