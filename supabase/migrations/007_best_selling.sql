create or replace function public.best_selling_products()
returns table (product_id uuid, rank bigint)
language sql
security definer
stable
set search_path = public
as $$
  select
    oi.product_id,
    row_number() over (order by sum(oi.quantity) desc, oi.product_id) as rank
  from order_items oi
  join orders o on o.id = oi.order_id
  where oi.product_id is not null
    and o.status not in ('cancelled', 'payment_rejected', 'returned')
  group by oi.product_id;
$$;

revoke all on function public.best_selling_products() from public;
grant execute on function public.best_selling_products() to anon, authenticated;