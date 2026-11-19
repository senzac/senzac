create table related_products (
  product_id uuid not null references products(id) on delete cascade,
  related_id uuid not null references products(id) on delete cascade,
  sort_order int not null default 0,
  primary key (product_id, related_id),
  check (product_id <> related_id)
);

alter table related_products enable row level security;

create policy "Public read related products" on related_products
  for select using (true);

create policy "Admin all related products" on related_products
  for all using (public.is_admin()) with check (public.is_admin());