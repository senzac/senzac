-- Customer review
create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  name text not null,
  rating int not null check (rating between 1 and 5),
  comment text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'hidden')),
  is_verified boolean not null default false,
  order_number text,
  created_at timestamptz not null default now()
);

create unique index reviews_verified_unique
  on reviews (product_id, order_number) where order_number is not null;
create index reviews_product_status_idx
  on reviews (product_id, status, created_at desc);

alter table reviews enable row level security;

create policy "Public read approved reviews" on reviews
  for select using (status = 'approved');
create policy "Admin all reviews" on reviews
  for all using (public.is_admin()) with check (public.is_admin());

-- Customer message
create table messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table messages enable row level security;

create policy "Admin all messages" on messages
  for all using (public.is_admin()) with check (public.is_admin());