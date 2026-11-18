-- Order tracking-e bhul try rokhar jonno
create table tracking_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  created_at timestamptz not null default now()
);
create index tracking_attempts_ip_idx on tracking_attempts (ip, created_at desc);
alter table tracking_attempts enable row level security;

-- Dashboard-er shob hishab ekshathe (shudhu admin)
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_today timestamp := date_trunc('day', (now() at time zone 'Asia/Dhaka'));
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN';
  end if;

  with valid as (
    select o.*, (o.created_at at time zone 'Asia/Dhaka') as local_ts
    from orders o
    where o.status not in ('cancelled', 'payment_rejected', 'returned')
  )
  select jsonb_build_object(
    'today', (select jsonb_build_object('sales', coalesce(sum(total), 0), 'orders', count(*))
              from valid where local_ts >= v_today),
    'last7', (select jsonb_build_object('sales', coalesce(sum(total), 0), 'orders', count(*))
              from valid where local_ts >= v_today - interval '6 days'),
    'last30', (select jsonb_build_object('sales', coalesce(sum(total), 0), 'orders', count(*))
               from valid where local_ts >= v_today - interval '29 days'),
    'all', (select jsonb_build_object('sales', coalesce(sum(total), 0), 'orders', count(*))
            from valid),
    'collected', (select coalesce(sum(total), 0) from valid where payment_status = 'paid'),
    'pending_collection', (select coalesce(sum(total), 0) from valid
                           where payment_status in ('pending_verification', 'unpaid_cod')),
    'by_status', (select coalesce(jsonb_object_agg(s.status, s.c), '{}'::jsonb)
                  from (select status, count(*) as c from orders group by status) s),
    'by_method', (select coalesce(jsonb_agg(jsonb_build_object(
                    'method', m.payment_method, 'orders', m.c, 'sales', m.s)), '[]'::jsonb)
                  from (select payment_method, count(*) as c, sum(total) as s
                        from valid group by payment_method) m),
    'top_products', (select coalesce(jsonb_agg(t), '[]'::jsonb)
                     from (select oi.product_name as name,
                                  sum(oi.quantity) as units,
                                  sum(oi.quantity * oi.unit_price) as revenue
                           from order_items oi
                           join valid vo on vo.id = oi.order_id
                           group by oi.product_name
                           order by units desc, revenue desc
                           limit 8) t),
    'top_districts', (select coalesce(jsonb_agg(d), '[]'::jsonb)
                      from (select district, count(*) as orders, sum(total) as sales
                            from valid
                            group by district
                            order by orders desc, sales desc
                            limit 6) d),
    'top_coupons', (select coalesce(jsonb_agg(c), '[]'::jsonb)
                    from (select coupon_code as code, count(*) as orders,
                                 sum(coupon_discount) as discount
                          from valid
                          where coupon_code is not null
                          group by coupon_code
                          order by orders desc
                          limit 6) c),
    'customers', (select count(*) from profiles where role = 'customer'),
    'unique_phones', (select count(distinct phone) from orders),
    'pending_verification', (select count(*) from orders where status = 'payment_verification'),
    'new_orders', (select count(*) from orders where status = 'order_placed'),
    'low_stock', (select count(*)
                  from product_variants pv
                  join products p on p.id = pv.product_id
                  where pv.is_active and p.is_archived = false and pv.stock <= 5),
    'low_stock_items', (select coalesce(jsonb_agg(x), '[]'::jsonb)
                        from (select p.id, p.name, pv.size, pv.color, pv.sku, pv.stock
                              from product_variants pv
                              join products p on p.id = pv.product_id
                              where pv.is_active and p.is_archived = false and pv.stock <= 5
                              order by pv.stock asc, p.name asc
                              limit 10) x)
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_dashboard_stats from public, anon;
grant execute on function public.admin_dashboard_stats to authenticated;

-- Daily / weekly / monthly sales (khali din-o dekhabe)
create or replace function public.admin_sales_series(p_period text)
returns table (out_period date, out_orders bigint, out_sales numeric)
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_start date;
  v_step interval;
  v_unit text;
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN';
  end if;

  if p_period = 'daily' then
    v_unit := 'day';
    v_step := interval '1 day';
    v_start := v_today - 29;
  elsif p_period = 'weekly' then
    v_unit := 'week';
    v_step := interval '1 week';
    v_start := date_trunc('week', v_today::timestamp)::date - 77;
  elsif p_period = 'monthly' then
    v_unit := 'month';
    v_step := interval '1 month';
    v_start := (date_trunc('month', v_today::timestamp) - interval '11 months')::date;
  else
    raise exception 'BAD_PERIOD';
  end if;

  return query
  select s.d::date,
         coalesce(c.cnt, 0)::bigint,
         coalesce(c.amount, 0)::numeric
  from generate_series(v_start::timestamp, v_today::timestamp, v_step) as s(d)
  left join (
    select date_trunc(v_unit, o.created_at at time zone 'Asia/Dhaka')::date as d,
           count(*) as cnt,
           sum(o.total) as amount
    from orders o
    where o.status not in ('cancelled', 'payment_rejected', 'returned')
      and (o.created_at at time zone 'Asia/Dhaka')::date >= v_start
    group by 1
  ) c on c.d = s.d::date
  order by s.d;
end;
$$;

revoke all on function public.admin_sales_series from public, anon;
grant execute on function public.admin_sales_series to authenticated;