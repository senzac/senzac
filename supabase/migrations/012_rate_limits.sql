create table rate_limits (
  id bigint generated always as identity primary key,
  bucket text not null,
  key text not null,
  created_at timestamptz not null default now()
);

create index rate_limits_lookup_idx on rate_limits (bucket, key, created_at desc);

alter table rate_limits enable row level security;