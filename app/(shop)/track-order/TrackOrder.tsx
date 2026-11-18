"use client";

import { useState } from "react";
import Link from "next/link";
import {
  STATUS_LABELS,
  PAYMENT_LABELS,
  METHOD_LABELS,
} from "@/lib/order-status";
import { trackOrder, type TrackedOrder } from "./actions";

const CLOSED = ["cancelled", "payment_rejected", "returned"];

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

const inputClass =
  "w-full border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-foreground";

function Timeline({ order }: { order: TrackedOrder }) {
  const flow =
    order.paymentMethod === "cod"
      ? [
          "order_placed",
          "confirmed",
          "processing",
          "shipped",
          "out_for_delivery",
          "delivered",
        ]
      : [
          "order_placed",
          "payment_verification",
          "confirmed",
          "processing",
          "shipped",
          "out_for_delivery",
          "delivered",
        ];

  const current = Math.max(0, flow.indexOf(order.status));

  return (
    <ol className="space-y-0">
      {flow.map((s, i) => {
        const done = i <= current;
        const isCurrent = i === current;
        return (
          <li key={s} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs ${
                  done
                    ? "border-foreground bg-foreground text-background"
                    : "border-line bg-white text-muted"
                }`}
              >
                {done ? "\u2713" : ""}
              </span>
              {i < flow.length - 1 && (
                <span
                  className={`h-8 w-px ${i < current ? "bg-foreground" : "bg-line"}`}
                />
              )}
            </div>
            <p
              className={`pt-0.5 text-sm ${
                isCurrent ? "font-semibold" : done ? "" : "text-muted"
              }`}
            >
              {STATUS_LABELS[s]}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export default function TrackOrder({ defaultOrder }: { defaultOrder: string }) {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await trackOrder(
      String(fd.get("order") ?? ""),
      String(fd.get("phone") ?? "")
    );
    if (res.ok) setOrder(res.order);
    else {
      setOrder(null);
      setError(res.error);
    }
    setBusy(false);
  }

  const closed = order ? CLOSED.includes(order.status) : false;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-8 text-center font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        Track order
      </h1>

      {!order && (
        <form onSubmit={onSubmit} className="space-y-4">
          <input
            name="order"
            required
            defaultValue={defaultOrder}
            placeholder="Order ID (SZ-XXXXXXXX)"
            className={`${inputClass} uppercase`}
          />
          <input
            name="phone"
            type="tel"
            inputMode="tel"
            required
            placeholder="Phone number used for the order"
            className={inputClass}
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-foreground py-3 text-sm uppercase tracking-wider text-background disabled:opacity-60"
          >
            {busy ? "Checking..." : "Track order"}
          </button>
        </form>
      )}

      {order && (
        <div className="space-y-8">
          <div className="border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-lg font-semibold tracking-wider">
                {order.orderNumber}
              </p>
              <span className="border border-line px-3 py-1 text-xs uppercase tracking-wider">
                {STATUS_LABELS[order.status] ?? order.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">Placed on {fmt(order.createdAt)}</p>
            <p className="mt-3 text-sm">
              Payment: {METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}{" "}
              <span className="text-muted">
                ({PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus})
              </span>
            </p>
          </div>

          {closed ? (
            <div className="border border-red-300 bg-white p-5 text-sm">
              <p className="font-semibold text-red-600">
                {STATUS_LABELS[order.status]}
              </p>
              <p className="mt-1 text-muted">
                Please contact us if you have any questions about this order.
              </p>
            </div>
          ) : (
            <Timeline order={order} />
          )}

          <section>
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wider">
              Updates
            </h2>
            <ul className="space-y-3 border-l border-line pl-4 text-sm">
              {order.history.map((h, i) => (
                <li key={i}>
                  <p className="font-medium">{STATUS_LABELS[h.status] ?? h.status}</p>
                  {h.note && <p className="text-muted">{h.note}</p>}
                  <p className="text-xs text-muted">{fmt(h.createdAt)}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="border border-line bg-white p-5">
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wider">
              Items
            </h2>
            <ul className="space-y-3">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex items-center gap-3 text-sm">
                  {i.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.image} alt="" className="h-16 w-12 object-cover" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{i.name}</p>
                    <p className="text-xs text-muted">
                      {i.color} / {i.size} x {i.quantity}
                    </p>
                  </div>
                  <p>{taka(i.unitPrice * i.quantity)}</p>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{taka(order.subtotal)}</dd>
              </div>
              {order.bundleDiscount > 0 && (
                <div className="flex justify-between text-green-700">
                  <dt>Bundle discount</dt>
                  <dd>-{taka(order.bundleDiscount)}</dd>
                </div>
              )}
              {order.couponDiscount > 0 && (
                <div className="flex justify-between text-green-700">
                  <dt>Coupon</dt>
                  <dd>-{taka(order.couponDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd>{taka(order.deliveryCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 font-semibold">
                <dt>Total</dt>
                <dd>{taka(order.total)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-muted">
              Delivering to {order.customerName}, {order.area}, {order.district}
            </p>
          </section>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setOrder(null)}
              className="text-xs uppercase tracking-wider text-muted underline"
            >
              Track another order
            </button>
            <span className="mx-3 text-muted">|</span>
            <Link
              href="/shop"
              className="text-xs uppercase tracking-wider text-muted underline"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}