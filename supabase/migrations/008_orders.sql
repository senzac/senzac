alter table orders add column if not exists stock_restored boolean not null default false;

insert into site_settings (key, value) values (
  'payment',
  '{"bkash":{"enabled":false,"number":"","instructions":""},"nagad":{"enabled":false,"number":"","instructions":""},"cod":{"enabled":true}}'::jsonb
) on conflict (key) do nothing;

-- Order toiri: shob ekshathe, ekta transaction-e
create or replace function public.place_order(
  p_user_id uuid,
  p_idempotency_key text,
  p_customer_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_district text,
  p_area text,
  p_zone_code text,
  p_subtotal numeric,
  p_bundle_discount numeric,
  p_coupon_code text,
  p_coupon_discount numeric,
  p_delivery_charge numeric,
  p_total numeric,
  p_payment_method text,
  p_transaction_id text,
  p_sender_number text,
  p_items jsonb
)
returns table (out_order_id uuid, out_order_number text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_status text;
  v_pay_status text;
  v_item jsonb;
  v_qty int;
  v_rows int;
  v_coupon record;
  v_count int;
begin
  -- Ekoi request duibar ashle ager order-i ferot
  if p_idempotency_key is not null then
    select o.id, o.order_number into v_order_id, v_order_number
    from orders o
    where o.idempotency_key = p_idempotency_key;
    if found then
      return query select v_order_id, v_order_number;
      return;
    end if;
  end if;

  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_ORDER';
  end if;

  if p_payment_method = 'cod' then
    v_status := 'order_placed';
    v_pay_status := 'unpaid_cod';
  else
    v_status := 'payment_verification';
    v_pay_status := 'pending_verification';
  end if;

  -- Coupon check (lock kore)
  if p_coupon_code is not null then
    select * into v_coupon from coupons c where c.code = p_coupon_code for update;
    if not found
       or not v_coupon.is_active
       or (v_coupon.expires_at is not null and v_coupon.expires_at < now())
       or (v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit) then
      raise exception 'COUPON_INVALID';
    end if;
    if v_coupon.per_customer_limit is not null then
      select count(*) into v_count
      from coupon_redemptions r
      where r.coupon_id = v_coupon.id
        and (r.phone = p_phone or (p_user_id is not null and r.user_id = p_user_id));
      if v_count >= v_coupon.per_customer_limit then
        raise exception 'COUPON_LIMIT';
      end if;
    end if;
  end if;

  -- Stock komano (stock na thakle sob rollback)
  for v_item in select jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 then
      raise exception 'BAD_QUANTITY';
    end if;
    update product_variants
       set stock = stock - v_qty
     where id = (v_item->>'variant_id')::uuid
       and stock >= v_qty
       and is_active = true;
    get diagnostics v_rows = row_count;
    if v_rows = 0 then
      raise exception 'OUT_OF_STOCK';
    end if;
  end loop;

  insert into orders (
    user_id, idempotency_key, customer_name, phone, email, address, district, area,
    delivery_zone_code, subtotal, bundle_discount, coupon_code, coupon_discount,
    delivery_charge, total, payment_method, payment_status, transaction_id,
    payment_sender_number, status
  ) values (
    p_user_id, p_idempotency_key, p_customer_name, p_phone, p_email, p_address, p_district, p_area,
    p_zone_code, p_subtotal, p_bundle_discount, p_coupon_code, p_coupon_discount,
    p_delivery_charge, p_total, p_payment_method, v_pay_status, p_transaction_id,
    p_sender_number, v_status
  )
  returning id, order_number into v_order_id, v_order_number;

  for v_item in select jsonb_array_elements(p_items) loop
    insert into order_items (
      order_id, product_id, variant_id, product_name, sku, size, color,
      unit_price, quantity, image_url
    )
    select v_order_id, p.id, v.id, p.name, v.sku, v.size, v.color,
           (v_item->>'unit_price')::numeric,
           (v_item->>'quantity')::int,
           coalesce(v.front_image_url, p.front_image_url)
    from product_variants v
    join products p on p.id = v.product_id
    where v.id = (v_item->>'variant_id')::uuid;
  end loop;

  if p_coupon_code is not null then
    update coupons set used_count = used_count + 1 where id = v_coupon.id;
    insert into coupon_redemptions (coupon_id, order_id, user_id, phone)
    values (v_coupon.id, v_order_id, p_user_id, p_phone);
  end if;

  insert into order_status_history (order_id, status, note)
  values (
    v_order_id,
    v_status,
    case when p_payment_method = 'cod'
         then 'Order placed.'
         else 'Order placed. Waiting for payment verification.' end
  );

  return query select v_order_id, v_order_number;
end;
$$;

revoke all on function public.place_order from public, anon, authenticated;
grant execute on function public.place_order to service_role;

-- Admin status update (cancel/reject korle stock ar coupon ferot)
create or replace function public.set_order_status(
  p_order_id uuid,
  p_status text,
  p_note text default null,
  p_payment_status text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o record;
  v_pay text;
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN';
  end if;

  if p_status not in (
    'order_placed', 'payment_verification', 'confirmed', 'processing',
    'shipped', 'out_for_delivery', 'delivered',
    'cancelled', 'payment_rejected', 'returned'
  ) then
    raise exception 'BAD_STATUS';
  end if;

  if p_payment_status is not null and p_payment_status not in (
    'pending_verification', 'paid', 'rejected', 'unpaid_cod', 'refunded'
  ) then
    raise exception 'BAD_PAYMENT_STATUS';
  end if;

  select * into o from orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if o.stock_restored and p_status not in ('cancelled', 'payment_rejected') then
    raise exception 'ORDER_CLOSED';
  end if;

  v_pay := p_payment_status;
  if v_pay is null and p_status = 'delivered' and o.payment_method = 'cod' then
    v_pay := 'paid';
  end if;

  update orders
     set status = p_status,
         payment_status = coalesce(v_pay, payment_status),
         updated_at = now()
   where id = p_order_id;

  insert into order_status_history (order_id, status, note)
  values (p_order_id, p_status, p_note);

  if p_status in ('cancelled', 'payment_rejected') and not o.stock_restored then
    update product_variants v
       set stock = v.stock + i.quantity
      from order_items i
     where i.order_id = p_order_id and i.variant_id = v.id;

    with d as (
      delete from coupon_redemptions where order_id = p_order_id returning coupon_id
    )
    update coupons c
       set used_count = greatest(c.used_count - 1, 0)
      from d
     where c.id = d.coupon_id;

    update orders set stock_restored = true where id = p_order_id;
  end if;
end;
$$;

revoke all on function public.set_order_status from public, anon;
grant execute on function public.set_order_status to authenticated;