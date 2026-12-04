alter table shipments add column if not exists last_synced_at timestamptz;
alter table shipments add column if not exists is_final boolean not null default false;

-- Parcel-er timeline (courier-er status bodlalei ekta line)
create table shipment_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references shipments(id) on delete cascade,
  status text not null,
  message text,
  created_at timestamptz not null default now()
);

create index shipment_events_shipment_idx
  on shipment_events (shipment_id, created_at);

alter table shipment_events enable row level security;

create policy "Staff read shipment events" on shipment_events
  for select using (public.is_staff());
create policy "Admin all shipment events" on shipment_events
  for all using (public.is_admin()) with check (public.is_admin());

-- Courier-er status theke order status bodlano (shudhu server (service role) chalate pare)
create or replace function public.courier_apply_status(
  p_order_id uuid,
  p_status text,
  p_note text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  o record;
  v_old int;
  v_new int;
begin
  if p_status not in ('shipped', 'out_for_delivery', 'delivered', 'returned') then
    raise exception 'BAD_STATUS';
  end if;

  select * into o from orders where id = p_order_id for update;
  if not found then
    return false;
  end if;

  -- Cancel/reject kora order-e kichu korbe na
  if o.stock_restored or o.status in ('cancelled', 'payment_rejected') then
    return false;
  end if;

  v_old := case o.status
    when 'order_placed' then 0
    when 'payment_verification' then 0
    when 'confirmed' then 1
    when 'processing' then 2
    when 'shipped' then 3
    when 'out_for_delivery' then 4
    when 'delivered' then 5
    when 'returned' then 6
    else 0 end;

  v_new := case p_status
    when 'shipped' then 3
    when 'out_for_delivery' then 4
    when 'delivered' then 5
    when 'returned' then 6
    else 0 end;

  -- Shudhu egiye jabe, pichhone jabe na
  if v_new <= v_old then
    return false;
  end if;

  update orders
     set status = p_status,
         payment_status = case
           when p_status = 'delivered' and o.payment_method = 'cod' then 'paid'
           else payment_status end,
         updated_at = now()
   where id = p_order_id;

  insert into order_status_history (order_id, status, note)
  values (p_order_id, p_status, p_note);

  return true;
end;
$$;

revoke all on function public.courier_apply_status from public, anon, authenticated;
grant execute on function public.courier_apply_status to service_role;