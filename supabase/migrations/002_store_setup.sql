-- Customer profile (login-er sathe jurbe)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- Admin check function
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Nijer role ber korar function
create or replace function public.my_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Notun user signup korle auto profile toiri
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.phone);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Wishlist
create table wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- Bundle offers (2 ta nile koto, 3 ta nile koto)
create table bundle_offers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  quantity int not null check (quantity >= 2),
  total_price numeric(10,2) not null check (total_price >= 0),
  product_id uuid references products(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Delivery zones
create table delivery_zones (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  charge numeric(10,2) not null check (charge >= 0),
  is_active boolean not null default true
);

insert into delivery_zones (code, name, charge) values
  ('dhaka_metro', 'Dhaka Metropolitan Area', 60),
  ('dhaka_district', 'Other areas within Dhaka District', 100),
  ('rest_of_bd', 'Rest of Bangladesh', 130);

-- Coupons
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order_amount numeric(10,2) not null default 0,
  expires_at timestamptz,
  usage_limit int,
  per_customer_limit int,
  used_count int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Homepage banners
create table banners (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  link_type text not null default 'none' check (link_type in ('none', 'collection', 'product')),
  link_id uuid,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Website settings (contact, social, payment number ...)
create table site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Security: RLS chalu
alter table profiles enable row level security;
alter table wishlists enable row level security;
alter table bundle_offers enable row level security;
alter table delivery_zones enable row level security;
alter table coupons enable row level security;
alter table banners enable row level security;
alter table site_settings enable row level security;

-- Profile: nijer ta dekhte/bodlate parbe (role bodlate parbe na)
create policy "Read own profile" on profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "Update own profile" on profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());

create policy "Admin manage profiles" on profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- Wishlist: shudhu nijer
create policy "Own wishlist" on wishlists
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Public read
create policy "Public read bundles" on bundle_offers
  for select using (is_active = true);

create policy "Public read delivery zones" on delivery_zones
  for select using (is_active = true);

create policy "Public read banners" on banners
  for select using (is_active = true);

create policy "Public read settings" on site_settings
  for select using (true);

-- Coupon: public read nei, shudhu server/admin
-- Admin full access
create policy "Admin all bundles" on bundle_offers
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all delivery zones" on delivery_zones
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all coupons" on coupons
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all banners" on banners
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all settings" on site_settings
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all collections" on collections
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all products" on products
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all product_collections" on product_collections
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin all variants" on product_variants
  for all using (public.is_admin()) with check (public.is_admin());