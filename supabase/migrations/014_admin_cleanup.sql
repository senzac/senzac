-- Ekta order puro muche fela (stock ar coupon count ferot)
create or replace function public.admin_delete_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o record;
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN';
  end if;

  select * into o from orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if not o.stock_restored then
    update product_variants v
       set stock = v.stock + i.quantity
      from order_items i
     where i.order_id = p_order_id and i.variant_id = v.id;
  end if;

  with d as (
    delete from coupon_redemptions where order_id = p_order_id returning coupon_id
  )
  update coupons c
     set used_count = greatest(c.used_count - 1, 0)
    from d
   where c.id = d.coupon_id;

  delete from orders where id = p_order_id;
end;
$$;

revoke all on function public.admin_delete_order from public, anon;
grant execute on function public.admin_delete_order to authenticated;

-- Shob order muche fela (test data cleanup)
create or replace function public.admin_clear_orders(p_confirm text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_orders int;
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN';
  end if;

  if p_confirm is distinct from 'DELETE ALL ORDERS' then
    raise exception 'NOT_CONFIRMED';
  end if;

  -- Stock ferot (jegulo ager-i ferot deya hoyni)
  update product_variants v
     set stock = v.stock + s.qty
    from (
      select i.variant_id, sum(i.quantity) as qty
      from order_items i
      join orders o on o.id = i.order_id
      where o.stock_restored = false and i.variant_id is not null
      group by i.variant_id
    ) s
   where v.id = s.variant_id;

  select count(*) into v_orders from orders;

  delete from orders where true;
  update coupons set used_count = 0 where true;
  delete from tracking_attempts where true;
  delete from rate_limits where true;

  return jsonb_build_object('orders_deleted', v_orders);
end;
$$;

revoke all on function public.admin_clear_orders from public, anon;
grant execute on function public.admin_clear_orders to authenticated;