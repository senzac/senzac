-- Product ar banner image-er bucket (public read)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp']),
  ('banner-images', 'banner-images', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Shobai image dekhte parbe
create policy "Public read product and banner images"
  on storage.objects for select
  using (bucket_id in ('product-images', 'banner-images'));

-- Shudhu admin upload, bodlano, delete korte parbe
create policy "Admin upload images"
  on storage.objects for insert
  with check (
    bucket_id in ('product-images', 'banner-images') and public.is_admin()
  );

create policy "Admin update images"
  on storage.objects for update
  using (
    bucket_id in ('product-images', 'banner-images') and public.is_admin()
  );

create policy "Admin delete images"
  on storage.objects for delete
  using (
    bucket_id in ('product-images', 'banner-images') and public.is_admin()
  );