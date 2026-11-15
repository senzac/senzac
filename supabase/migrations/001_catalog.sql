-- Collections (Gaming, Anime, Streetwear ...)
create table collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Products (T-shirts)
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  category text,
  keywords text,
  price numeric(10,2) not null check (price >= 0),
  discount_price numeric(10,2) check (discount_price >= 0),
  front_image_url text,
  back_image_url text,
  size_chart jsonb,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_price is null or discount_price < price)
);

-- Product <-> Collection
create table product_collections (
  product_id uuid not null references products(id) on delete cascade,
  collection_id uuid not null references collections(id) on delete cascade,
  primary key (product_id, collection_id)
);

-- Variants (size + color + stock + SKU)
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text unique not null,
  size text not null,
  color text not null,
  stock int not null default 0 check (stock >= 0),
  front_image_url text,
  back_image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, size, color)
);

-- Security: sobar jonno RLS chalu
alter table collections enable row level security;
alter table products enable row level security;
alter table product_collections enable row level security;
alter table product_variants enable row level security;

-- Customer shudhu active jinis dekhte parbe, kichu bodlate parbe na
create policy "Public read collections" on collections
  for select using (is_active = true);

create policy "Public read products" on products
  for select using (is_active = true and is_archived = false);

create policy "Public read product_collections" on product_collections
  for select using (true);

create policy "Public read variants" on product_variants
  for select using (is_active = true);