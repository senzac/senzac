import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  STATUS_LABELS,
  PAYMENT_LABELS,
  METHOD_LABELS,
} from "@/lib/order-status";

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ phone: string }>;
}) {
  await connection();

  const { phone } = await params;
  if (!/^01[3-9]\d{8}$/.test(phone)) notFound();

  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id, order_number, customer_name, email, address, area, district, total, status, payment_method, payment_status, created_at"
    )
    .eq("phone", phone)
    .order("created_at", { ascending: false })
    .limit(200);

  if (!orders || orders.length === 0) notFound();

  const latest = orders[0];
  const valid = orders.filter(
    (o) => !["cancelled", "payment_rejected", "returned"].includes(o.status as string)
  );
  const spent = valid.reduce((sum, o) => sum + Number(o.total), 0);

  return (
    <div className="max-w-4xl">
      <Link
        href="/admin/customers"
        className="mb-4 inline-block text-sm text-muted hover:text-foreground"
      >
        &larr; Back to customers
      </Link>

      <h1 className="mb-6 text-2xl font-semibold">{latest.customer_name}</h1>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="border border-line bg-white p-5">
          <p className="text-xs uppercase tracking-wider text-muted">Phone</p>
          <p className="mt-1 font-medium">{phone}</p>
          {latest.email && <p className="text-sm text-muted">{latest.email}</p>}
        </div>
        <div className="border border-line bg-white p-5">
          <p className="text-xs uppercase tracking-wider text-muted">Orders</p>
          <p className="mt-1 text-2xl font-semibold">{orders.length}</p>
        </div>
        <div className="border border-line bg-white p-5">
          <p className="text-xs uppercase tracking-wider text-muted">Total spent</p>
          <p className="mt-1 text-2xl font-semibold">
            Tk {spent.toLocaleString("en-US")}
          </p>
        </div>
      </div>

      <p className="mb-6 text-sm text-muted">
        Last address: {latest.address}, {latest.area}, {latest.district}
      </p>

      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs uppercase text-muted">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Date</th>
              <th className="p-3">Total</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-line last:border-0">
                <td className="p-3 font-medium">
                  <Link href={`/admin/orders/${o.id}`} className="underline">
                    {o.order_number}
                  </Link>
                </td>
                <td className="p-3 text-xs">{fmt(o.created_at)}</td>
                <td className="p-3">Tk {Number(o.total)}</td>
                <td className="p-3">
                  {METHOD_LABELS[o.payment_method] ?? o.payment_method}
                  <span className="block text-xs text-muted">
                    {PAYMENT_LABELS[o.payment_status] ?? o.payment_status}
                  </span>
                </td>
                <td className="p-3">{STATUS_LABELS[o.status] ?? o.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}