import { connection } from "next/server";
import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import {
  STATUS_LABELS,
  PAYMENT_LABELS,
  METHOD_LABELS,
} from "@/lib/order-status";
import DangerZone from "./DangerZone";

type SP = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 25;

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  await connection();

  const sp = await searchParams;
  const q = first(sp.q).replace(/[^A-Za-z0-9 +\-]/g, "").trim().slice(0, 40);
  const status = first(sp.status);
  const pay = first(sp.pay);
  const page = Math.max(1, Math.floor(Number(first(sp.page)) || 1));

  const { supabase, role } = await requireStaff();

  let query = supabase
    .from("orders")
    .select(
      "id, order_number, customer_name, phone, total, payment_method, payment_status, status, created_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (status && status in STATUS_LABELS) query = query.eq("status", status);
  if (pay && pay in PAYMENT_LABELS) query = query.eq("payment_status", pay);
  if (q) {
    query = query.or(
      `order_number.ilike.%${q}%,phone.ilike.%${q}%,customer_name.ilike.%${q}%`
    );
  }

  const { data: orders, count } = await query;
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const { count: allCount } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true });

  function pageHref(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (pay) params.set("pay", pay);
    params.set("page", String(p));
    return `/admin/orders?${params.toString()}`;
  }

  const selectClass = "border border-line bg-white px-3 py-2 text-sm";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <a
          href="/admin/export/orders"
          className="border border-line bg-white px-5 py-2 text-xs uppercase tracking-wider hover:bg-foreground hover:text-background"
        >
          Export CSV (Excel)
        </a>
      </div>

      <form method="get" className="mb-6 flex flex-wrap gap-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="Order ID, phone, name"
          className="w-64 border border-line bg-white px-3 py-2 text-sm"
        />
        <select name="status" defaultValue={status} className={selectClass}>
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select name="pay" defaultValue={pay} className={selectClass}>
          <option value="">All payments</option>
          {Object.entries(PAYMENT_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="bg-foreground px-5 py-2 text-sm uppercase tracking-wider text-background"
        >
          Filter
        </button>
        <Link
          href="/admin/orders"
          className="border border-line px-5 py-2 text-sm uppercase tracking-wider"
        >
          Reset filters
        </Link>
      </form>

      <p className="mb-3 text-sm text-muted">{total} order</p>

      {!orders || orders.length === 0 ? (
        <p className="text-sm text-muted">No orders found.</p>
      ) : (
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Date</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Total</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-line last:border-0">
                  <td className="p-3 font-medium">{o.order_number}</td>
                  <td className="p-3 text-xs">{fmt(o.created_at)}</td>
                  <td className="p-3">
                    {o.customer_name}
                    <span className="block text-xs text-muted">{o.phone}</span>
                  </td>
                  <td className="p-3">Tk {Number(o.total)}</td>
                  <td className="p-3">
                    {METHOD_LABELS[o.payment_method] ?? o.payment_method}
                    <span className="block text-xs text-muted">
                      {PAYMENT_LABELS[o.payment_status] ?? o.payment_status}
                    </span>
                  </td>
                  <td className="p-3">{STATUS_LABELS[o.status] ?? o.status}</td>
                  <td className="p-3 text-right">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="mt-4 flex items-center gap-4 text-sm">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="underline">
              &larr; Previous
            </Link>
          )}
          <span className="text-muted">
            Page {page} / {pages}
          </span>
          {page < pages && (
            <Link href={pageHref(page + 1)} className="underline">
              Next &rarr;
            </Link>
          )}
        </div>
      )}

      {role === "admin" && <DangerZone total={allCount ?? 0} />}
    </div>
  );
}