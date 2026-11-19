import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireUser } from "@/lib/customer";
import AccountNav from "@/components/AccountNav";
import { STATUS_LABELS, METHOD_LABELS } from "@/lib/order-status";

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
  });
}

async function Content() {
  await connection();
  const { supabase, user } = await requireUser("/account/orders");

  const { data: orders } = await supabase
    .from("orders")
    .select("id, order_number, total, status, payment_method, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        My account
      </h1>
      <AccountNav active="orders" />

      {!orders || orders.length === 0 ? (
        <div className="text-sm text-muted">
          <p className="mb-2">You have no orders yet.</p>
          <p className="text-xs">
            Orders placed while logged in appear here. For guest orders, use{" "}
            <Link href="/track-order" className="underline">
              Track Order
            </Link>
            .
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/account/orders/${o.id}`}
                className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm hover:bg-white"
              >
                <div>
                  <p className="font-medium tracking-wide">{o.order_number}</p>
                  <p className="text-xs text-muted">
                    {fmt(o.created_at)} &middot;{" "}
                    {METHOD_LABELS[o.payment_method] ?? o.payment_method}
                  </p>
                </div>
                <div className="text-right">
                  <p>{"\u09F3" + Number(o.total).toLocaleString("en-US")}</p>
                  <p className="text-xs uppercase tracking-wider text-muted">
                    {STATUS_LABELS[o.status] ?? o.status}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AccountOrdersPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content />
    </Suspense>
  );
}