create table size_chart_templates (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  chart jsonb not null,
  created_at timestamptz not null default now()
);

alter table size_chart_templates enable row level security;

create policy "Admin all size chart templates" on size_chart_templates
  for all using (public.is_admin()) with check (public.is_admin());