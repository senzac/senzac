create or replace function public.admin_customer_list(
  p_q text,
  p_limit int,
  p_offset int
)
returns table (
  out_phone text,
  out_name text,
  out_email text,
  out_orders bigint,
  out_spent numeric,
  out_last_order timestamptz,
  out_registered boolean,
  out_total bigint
)
language plpgsql
security definer
stable
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN';
  end if;

  return query
  select g.phone, g.name, g.email, g.orders, g.spent, g.last_order, g.registered,
         count(*) over ()
  from (
    select o.phone,
           (array_agg(o.customer_name order by o.created_at desc))[1] as name,
           (array_agg(o.email order by o.created_at desc) filter (where o.email is not null))[1] as email,
           count(*) as orders,
           coalesce(sum(o.total) filter (
             where o.status not in ('cancelled', 'payment_rejected', 'returned')), 0) as spent,
           max(o.created_at) as last_order,
           bool_or(o.user_id is not null) as registered
    from orders o
    group by o.phone
  ) g
  where p_q is null
     or p_q = ''
     or g.phone ilike '%' || p_q || '%'
     or g.name ilike '%' || p_q || '%'
     or coalesce(g.email, '') ilike '%' || p_q || '%'
  order by g.last_order desc
  limit p_limit offset p_offset;
end;
$$;

revoke all on function public.admin_customer_list from public, anon;
grant execute on function public.admin_customer_list to authenticated;