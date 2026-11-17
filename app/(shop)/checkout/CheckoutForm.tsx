"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-store";
import {
  DISTRICTS,
  DHAKA_METRO_AREAS,
  DHAKA_OTHER_AREAS,
} from "@/lib/bd-locations";
import type { PaymentSettings } from "@/lib/payment-settings";
import { priceCheckout, placeOrder, type CheckoutPriced } from "./actions";

function taka(n: number) {
  return "\u09F3" + Number(n).toLocaleString("en-US");
}

const inputClass =
  "w-full border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-foreground";

type MethodId = "bkash" | "nagad" | "cod";

export default function CheckoutForm({ payment }: { payment: PaymentSettings }) {
  const router = useRouter();
  const { items, coupon, ready, clear } = useCart();

  const [district, setDistrict] = useState("");
  const [area, setArea] = useState("");
  const [chosen, setChosen] = useState<MethodId | "">("");
  const [result, setResult] = useState<{ key: string; data: CheckoutPriced } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef<string | null>(null);

  const methods: { id: MethodId; label: string }[] = [];
  if (payment.bkash.enabled) methods.push({ id: "bkash", label: "bKash" });
  if (payment.nagad.enabled) methods.push({ id: "nagad", label: "Nagad" });
  if (payment.cod.enabled) methods.push({ id: "cod", label: "Cash on Delivery" });
  const method: MethodId | "" = chosen || methods[0]?.id || "";

  const key = JSON.stringify({ items, coupon, district, area });

  useEffect(() => {
    if (!ready || items.length === 0) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await priceCheckout({
          items,
          couponCode: coupon || undefined,
          district,
          area,
        });
        if (!cancelled) setResult({ key, data });
      } catch {
        // pore abar try hobe
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, ready, items, coupon, district, area]);

  if (!ready || placed) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center text-sm text-muted">
        {placed ? "Placing your order..." : "Loading checkout..."}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center">
        <h1 className="mb-4 font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
          Your bag is empty
        </h1>
        <Link
          href="/shop"
          className="inline-block bg-foreground px-8 py-3 text-sm uppercase tracking-wider text-background"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  if (methods.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center text-sm text-muted">
        Checkout is temporarily unavailable. Please try again later.
      </div>
    );
  }

  const data = result?.data ?? null;
  const loading = !result || result.key !== key;
  const hasUnavailable = !!data && data.lines.some((l) => !l.available);
  const zoneReady = !!data && data.zoneCode !== null && data.deliveryCharge !== null;
  const canSubmit =
    !!data && !loading && !hasUnavailable && zoneReady && !submitting;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!data || !canSubmit || !method) return;

    const fd = new FormData(e.currentTarget);
    setSubmitting(true);
    setError(null);
    if (!keyRef.current) keyRef.current = crypto.randomUUID();

    const res = await placeOrder({
      items,
      couponCode: coupon || undefined,
      name: String(fd.get("name") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      email: String(fd.get("email") ?? ""),
      address: String(fd.get("address") ?? ""),
      district,
      area,
      paymentMethod: method,
      transactionId: String(fd.get("transaction_id") ?? ""),
      senderNumber: String(fd.get("sender_number") ?? ""),
      expectedTotal: data.total,
      idempotencyKey: keyRef.current,
    });

    if (!res.ok) {
      setError(res.error);
      setSubmitting(false);
      return;
    }

    setPlaced(true);
    clear();
    router.push(`/order-success?o=${encodeURIComponent(res.orderNumber)}`);
  }

  const selected = method === "bkash" || method === "nagad" ? payment[method] : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
      <h1 className="mb-8 text-center font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        Checkout
      </h1>

      <form onSubmit={onSubmit} className="grid gap-10 md:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {/* Delivery details */}
          <section>
            <h2 className="mb-4 text-sm font-medium uppercase tracking-wider">
              Delivery details
            </h2>
            <div className="space-y-4">
              <input
                name="name"
                required
                autoComplete="name"
                placeholder="Full name *"
                className={inputClass}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  required
                  autoComplete="tel"
                  placeholder="Mobile number * (01XXXXXXXXX)"
                  className={inputClass}
                />
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Email (optional)"
                  className={inputClass}
                />
              </div>
              <textarea
                name="address"
                required
                rows={3}
                autoComplete="street-address"
                placeholder="Full delivery address * (house, road, village)"
                className={inputClass}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <select
                  required
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    setArea("");
                  }}
                  className={inputClass}
                >
                  <option value="">District *</option>
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                {district === "Dhaka" ? (
                  <select
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Area / Thana *</option>
                    <optgroup label="Dhaka Metropolitan Area">
                      {DHAKA_METRO_AREAS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Other areas in Dhaka District">
                      {DHAKA_OTHER_AREAS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                ) : (
                  <input
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Area / Upazila / Thana *"
                    className={inputClass}
                    disabled={!district}
                  />
                )}
              </div>
              <p className="text-xs text-muted">
                {zoneReady
                  ? `Delivery charge: ${taka(data!.deliveryCharge as number)}`
                  : "Select your district and area to see the delivery charge."}
              </p>
            </div>
          </section>

          {/* Payment */}
          <section>
            <h2 className="mb-4 text-sm font-medium uppercase tracking-wider">
              Payment method
            </h2>
            <div className="space-y-3">
              {methods.map((m) => (
                <label
                  key={m.id}
                  className={`flex cursor-pointer items-center gap-3 border p-4 text-sm ${
                    method === m.id ? "border-foreground" : "border-line"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={method === m.id}
                    onChange={() => setChosen(m.id)}
                  />
                  {m.label}
                </label>
              ))}
            </div>

            {method === "cod" && (
              <p className="mt-4 text-sm text-muted">
                Pay in cash when your order is delivered.
              </p>
            )}

            {selected && (
              <div className="mt-4 space-y-4 border border-line bg-white p-4 text-sm">
                <p>
                  Send <strong>{data ? taka(data.total) : "the total"}</strong> to
                  our {method === "bkash" ? "bKash" : "Nagad"} number:
                </p>
                <p className="text-xl font-semibold tracking-wider">
                  {selected.number}
                </p>
                {selected.instructions && (
                  <p className="whitespace-pre-line text-muted">
                    {selected.instructions}
                  </p>
                )}
                <input
                  name="transaction_id"
                  required
                  maxLength={20}
                  placeholder="Transaction ID *"
                  className={`${inputClass} uppercase`}
                />
                <input
                  name="sender_number"
                  type="tel"
                  inputMode="tel"
                  placeholder="Number you paid from (optional)"
                  className={inputClass}
                />
                <p className="text-xs text-muted">
                  Your order will be confirmed after we verify the payment.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit border border-line bg-white p-5">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wider">
            Order summary
          </h2>

          {!data ? (
            <p className="text-sm text-muted">Loading...</p>
          ) : (
            <div className={loading ? "opacity-60" : ""}>
              <ul className="mb-4 space-y-3 border-b border-line pb-4">
                {data.lines.map((l) => (
                  <li key={l.variantId} className="flex justify-between gap-3 text-sm">
                    <span>
                      {l.name}
                      <span className="block text-xs text-muted">
                        {l.color} / {l.size} x {l.quantity}
                      </span>
                      {l.message && (
                        <span className="block text-xs text-red-600">{l.message}</span>
                      )}
                    </span>
                    {l.available && <span>{taka(l.unitPrice * l.quantity)}</span>}
                  </li>
                ))}
              </ul>

              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{taka(data.subtotal)}</dd>
                </div>
                {data.bundleDiscount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <dt>Bundle discount</dt>
                    <dd>-{taka(data.bundleDiscount)}</dd>
                  </div>
                )}
                {data.couponDiscount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <dt>Coupon ({data.couponCode})</dt>
                    <dd>-{taka(data.couponDiscount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt>Delivery</dt>
                  <dd>
                    {data.deliveryCharge === null
                      ? "Select area"
                      : taka(data.deliveryCharge)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-base font-medium">
                  <dt>Total</dt>
                  <dd>{taka(data.total)}</dd>
                </div>
              </dl>

              {coupon && data.couponError && (
                <p className="mt-3 text-xs text-red-600">{data.couponError}</p>
              )}
              {hasUnavailable && (
                <p className="mt-3 text-xs text-red-600">
                  Some items are sold out.{" "}
                  <Link href="/cart" className="underline">
                    Review your bag
                  </Link>
                </p>
              )}
            </div>
          )}

          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={!canSubmit}
            className="mt-5 w-full bg-foreground py-3 text-sm uppercase tracking-wider text-background disabled:opacity-40"
          >
            {submitting ? "Placing order..." : "Place order"}
          </button>

          <Link
            href="/cart"
            className="mt-3 block text-center text-xs uppercase tracking-wider text-muted underline"
          >
            Back to bag
          </Link>
        </aside>
      </form>
    </div>
  );
}