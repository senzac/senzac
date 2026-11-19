import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/customer";
import AccountNav from "@/components/AccountNav";
import {
  STATUS_LABELS,
  PAYMENT_LABELS,
  METHOD_LABELS,
} from "@/lib/order-status";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function taka(n: number) {
  return "\u09F3" + Number(n).toLocaleString("en-US");
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { supabase, user } = await requireUser(`/account/orders/${id}`);

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!order) notFound();

  const { data: items } = await supabase
    .from("order_items")
    .select("id, product_name, size, color, unit_price, quantity, image_url")
    .eq("order_id", id);

  const { data: history } = await supabase
    .from("order_status_history")
    .select("id, status, note, created_at")
    .eq("order_id", id)
    .order("created_at", { ascending: true });

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        My account
      </h1>
      <AccountNav active="orders" />

      <Link href="/account/orders" className="mb-4 inline-block text-sm text-muted">
        &larr; All orders
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h2 className="text-xl font-semibold tracking-wider">
          {order.order_number}
        </h2>
        <span className="border border-line px-3 py-1 text-xs uppercase tracking-wider">
          {STATUS_LABELS[order.status] ?? order.status}
        </span>
      </div>
      <p className="mb-6 text-sm text-muted">
        Placed on {fmt(order.created_at)} &middot;{" "}
        {METHOD_LABELS[order.payment_method] ?? order.payment_method} (
        {PAYMENT_LABELS[order.payment_status] ?? order.payment_status})
      </p>

      <ul className="mb-6 divide-y divide-line border-y border-line">
        {(items ?? []).map((i) => (
          <li key={i.id} className="flex items-center gap-3 py-3 text-sm">
            {i.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={i.image_url} alt="" className="h-16 w-12 object-cover" />
            )}
            <div className="flex-1">
              <p className="font-medium">{i.product_name}</p>
              <p className="text-xs text-muted">
                {i.color} / {i.size} x {i.quantity}
              </p>
            </div>
            <p>{taka(Number(i.unit_price) * Number(i.quantity))}</p>
          </li>
        ))}
      </ul>

      <dl className="mb-8 ml-auto max-w-xs space-y-1 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{taka(Number(order.subtotal))}</dd>
        </div>
        {Number(order.bundle_discount) > 0 && (
          <div className="flex justify-between text-green-700">
            <dt>Bundle discount</dt>
            <dd>-{taka(Number(order.bundle_discount))}</dd>
          </div>
        )}
        {Number(order.coupon_discount) > 0 && (
          <div className="flex justify-between text-green-700">
            <dt>Coupon</dt>
            <dd>-{taka(Number(order.coupon_discount))}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Delivery</dt>
          <dd>{taka(Number(order.delivery_charge))}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-2 font-semibold">
          <dt>Total</dt>
          <dd>{taka(Number(order.total))}</dd>
        </div>
      </dl>

      <p className="mb-8 text-sm text-muted">
        Delivering to {order.customer_name}, {order.address}, {order.area},{" "}
        {order.district}
      </p>

      <h3 className="mb-3 text-sm font-medium uppercase tracking-wider">Updates</h3>
      <ul className="space-y-3 border-l border-line pl-4 text-sm">
        {(history ?? []).map((h) => (
          <li key={h.id}>
            <p className="font-medium">{STATUS_LABELS[h.status] ?? h.status}</p>
            {h.note && <p className="text-muted">{h.note}</p>}
            <p className="text-xs text-muted">{fmt(h.created_at)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AccountOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content params={params} />
    </Suspense>
  );
}