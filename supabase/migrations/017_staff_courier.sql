-- 1) Notun role: staff
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles
  add constraint profiles_role_check
  check (role in ('customer', 'staff', 'admin'));

create or replace function public.is_staff()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'staff')
  );
$$;

-- 2) Courier shipment
create table shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references orders(id) on delete cascade,
  provider text not null check (provider in ('steadfast', 'pathao')),
  consignment_id text not null,
  tracking_code text,
  tracking_url text,
  cod_amount numeric(10,2) not null default 0,
  status text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table shipments enable row level security;

create policy "Staff read shipments" on shipments
  for select using (public.is_staff());
create policy "Staff insert shipments" on shipments
  for insert with check (public.is_staff());
create policy "Admin all shipments" on shipments
  for all using (public.is_admin()) with check (public.is_admin());

-- 3) Staff-er jonno extra permission (admin-er policy-r sathe jure kaj kore)
create policy "Staff read orders" on orders
  for select using (public.is_staff());
create policy "Staff read order items" on order_items
  for select using (public.is_staff());
create policy "Staff read order history" on order_status_history
  for select using (public.is_staff());
create policy "Staff manage messages" on messages
  for all using (public.is_staff()) with check (public.is_staff());
create policy "Staff read products" on products
  for select using (public.is_staff());
create policy "Staff read variants" on product_variants
  for select using (public.is_staff());
create policy "Staff update variants" on product_variants
  for update using (public.is_staff()) with check (public.is_staff());

-- 4) Order status: ekhon staff-o korte pare (cancel hole stock ferot ashe)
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
  if not public.is_staff() then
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

-- 5) Customers list: staff-o dekhte pare
create or replace function public.admin_customer_list(
  p_q text,
  p_limit int,
  p_offset int
)
returns table (
  out_phone text,
  out_name text,
  out_email text,
  out_orders bigint,
  out_spent numeric,
  out_last_order timestamptz,
  out_registered boolean,
  out_total bigint
)
language plpgsql
security definer
stable
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'NOT_ADMIN';
  end if;

  return query
  select g.phone, g.name, g.email, g.orders, g.spent, g.last_order, g.registered,
         count(*) over ()
  from (
    select o.phone,
           (array_agg(o.customer_name order by o.created_at desc))[1] as name,
           (array_agg(o.email order by o.created_at desc) filter (where o.email is not null))[1] as email,
           count(*) as orders,
           coalesce(sum(o.total) filter (
             where o.status not in ('cancelled', 'payment_rejected', 'returned')), 0) as spent,
           max(o.created_at) as last_order,
           bool_or(o.user_id is not null) as registered
    from orders o
    group by o.phone
  ) g
  where p_q is null
     or p_q = ''
     or g.phone ilike '%' || p_q || '%'
     or g.name ilike '%' || p_q || '%'
     or coalesce(g.email, '') ilike '%' || p_q || '%'
  order by g.last_order desc
  limit p_limit offset p_offset;
end;
$$;

revoke all on function public.admin_customer_list from public, anon;
grant execute on function public.admin_customer_list to authenticated;