-- Orders
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null
    default ('SZ-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8))),
  user_id uuid references auth.users(id) on delete set null,
  idempotency_key text unique,

  customer_name text not null,
  phone text not null,
  email text,
  address text not null,
  district text not null,
  area text not null,
  delivery_zone_code text not null references delivery_zones(code),

  subtotal numeric(10,2) not null check (subtotal >= 0),
  bundle_discount numeric(10,2) not null default 0 check (bundle_discount >= 0),
  coupon_code text,
  coupon_discount numeric(10,2) not null default 0 check (coupon_discount >= 0),
  delivery_charge numeric(10,2) not null default 0 check (delivery_charge >= 0),
  total numeric(10,2) not null check (total >= 0),

  payment_method text not null check (payment_method in ('bkash', 'nagad', 'cod')),
  payment_status text not null default 'pending_verification'
    check (payment_status in ('pending_verification', 'paid', 'rejected', 'unpaid_cod', 'refunded')),
  transaction_id text,
  payment_sender_number text,

  status text not null default 'order_placed'
    check (status in (
      'order_placed', 'payment_verification', 'confirmed', 'processing',
      'shipped', 'out_for_delivery', 'delivered',
      'cancelled', 'payment_rejected', 'returned'
    )),

  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ekoi Transaction ID duibar use kora jabe na (rejected chhara)
create unique index orders_unique_trx
  on orders (payment_method, transaction_id)
  where transaction_id is not null and payment_status <> 'rejected';

create index orders_user_idx on orders (user_id);
create index orders_phone_idx on orders (phone);
create index orders_status_idx on orders (status);
create index orders_created_idx on orders (created_at desc);

-- Order items (order-er shomoy-er price ar naam save thake)
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null,
  sku text,
  size text not null,
  color text not null,
  unit_price numeric(10,2) not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  image_url text
);

create index order_items_order_idx on order_items (order_id);

-- Status history (tracking timeline)
create table order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);

create index order_status_history_order_idx on order_status_history (order_id);

-- Coupon use (per-customer limit check-er jonno)
create table coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references coupons(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  phone text not null,
  created_at timestamptz not null default now()
);

create index coupon_redemptions_coupon_idx on coupon_redemptions (coupon_id);

-- Back-in-stock notify
create table stock_notifications (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references product_variants(id) on delete cascade,
  email text not null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (variant_id, email)
);

-- Security: RLS chalu
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_status_history enable row level security;
alter table coupon_redemptions enable row level security;
alter table stock_notifications enable row level security;

-- Customer shudhu nijer order dekhte parbe
create policy "Read own orders" on orders
  for select using (user_id = auth.uid());

create policy "Read own order items" on order_items
  for select using (
    exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "Read own order history" on order_status_history
  for select using (
    exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid())
  );

-- Admin shob dekhte/bodlate parbe
create policy "Admin all orders" on orders
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all order items" on order_items
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all order history" on order_status_history
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all redemptions" on coupon_redemptions
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all stock notifications" on stock_notifications
  for all using (public.is_admin()) with check (public.is_admin());

-- Note: order toiri, guest tracking, coupon check, stock komano
-- shob server (service role) theke hobe. Browser theke order insert kora jabe na.