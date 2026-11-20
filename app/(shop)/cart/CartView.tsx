"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-store";
import { priceCart } from "./actions";
import type { PricedCart } from "@/lib/cart-types";

function taka(n: number) {
  return "\u09F3" + Number(n).toLocaleString("en-US");
}

export default function CartView() {
  const { items, coupon, ready, setQty, remove, setCoupon } = useCart();
  const [result, setResult] = useState<{ key: string; data: PricedCart } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");

  const key = JSON.stringify({ items, coupon });

  useEffect(() => {
    if (!ready || items.length === 0) return;
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const data = await priceCart({
          items,
          couponCode: coupon || undefined,
        });
        if (cancelled) return;
        setError(null);
        setResult({ key, data });

        // Stock kom thakle quantity server-er moto thik kora
        for (const line of data.lines) {
          const cur = items.find((i) => i.variantId === line.variantId);
          if (cur && line.available && line.quantity !== cur.quantity) {
            setQty(line.variantId, line.quantity);
          }
        }
      } catch {
        if (!cancelled) setError("Could not load prices. Please refresh the page.");
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, ready, items, coupon, setQty]);

  if (!ready) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center text-sm text-muted">
        Loading cart...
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

  const data = result?.data ?? null;
  const loading = !result || result.key !== key;
  const hasUnavailable = !!data && data.lines.some((l) => !l.available);
  const blocked = loading || !data || hasUnavailable || data.itemCount === 0;

  function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setCoupon(code.trim());
    setCode("");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
      <h1 className="mb-8 text-center font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        Shopping bag
      </h1>

      {error && <p className="mb-4 text-center text-sm text-red-600">{error}</p>}

      <div className="grid gap-10 md:grid-cols-[1fr_340px]">
        {/* Lines */}
        <div className={loading ? "opacity-60" : ""}>
          {!data ? (
            <p className="text-sm text-muted">Loading prices...</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {data.lines.map((line) => {
                const maxQty = Math.max(1, Math.min(line.stock, 10));
                const discounted = line.unitPrice < line.originalPrice;
                return (
                  <li key={line.variantId} className="flex gap-4 py-5">
                    <div className="h-28 w-22 shrink-0 bg-line">
                      {line.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={line.image}
                          alt={line.name}
                          className="h-28 w-22 object-cover"
                        />
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        {line.slug ? (
                          <Link
                            href={`/products/${line.slug}`}
                            className="text-sm font-medium uppercase tracking-wide hover:opacity-60"
                          >
                            {line.name}
                          </Link>
                        ) : (
                          <p className="text-sm font-medium">{line.name}</p>
                        )}
                        {line.size && (
                          <p className="mt-1 text-xs text-muted">
                            {line.color} / {line.size}
                          </p>
                        )}
                        {line.available && (
                          <p className="mt-1 text-sm">
                            {discounted && (
                              <span className="mr-2 text-muted line-through">
                                {taka(line.originalPrice)}
                              </span>
                            )}
                            {taka(line.unitPrice)}
                          </p>
                        )}
                        {line.message && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            {line.message}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-4">
                        {line.available && (
                          <div className="flex items-center border border-line">
                            <button
                              type="button"
                              onClick={() => setQty(line.variantId, line.quantity - 1)}
                              className="h-8 w-8"
                              aria-label="Decrease quantity"
                            >
                              &minus;
                            </button>
                            <span className="w-8 text-center text-sm">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setQty(
                                  line.variantId,
                                  Math.min(maxQty, line.quantity + 1)
                                )
                              }
                              disabled={line.quantity >= maxQty}
                              className="h-8 w-8 disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => remove(line.variantId)}
                          className="text-xs uppercase tracking-wider text-muted underline hover:text-foreground"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {line.available && (
                      <p className="text-sm font-medium">
                        {taka(line.unitPrice * line.quantity)}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Summary */}
        <aside className="h-fit border border-line bg-white p-5">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wider">
            Order summary
          </h2>

          {/* Coupon */}
          <div className="mb-5">
            {coupon ? (
              <div className="text-sm">
                <p>
                  Coupon: <span className="font-medium">{coupon}</span>{" "}
                  <button
                    type="button"
                    onClick={() => setCoupon("")}
                    className="ml-2 text-xs underline"
                  >
                    Remove
                  </button>
                </p>
                {data?.couponError && (
                  <p className="mt-1 text-xs text-red-600">{data.couponError}</p>
                )}
              </div>
            ) : (
              <form onSubmit={applyCoupon} className="flex gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Coupon code"
                  maxLength={30}
                  className="w-full border border-line bg-white px-3 py-2 text-sm uppercase outline-none focus:border-foreground"
                />
                <button
                  type="submit"
                  className="border border-foreground px-4 text-sm uppercase tracking-wider"
                >
                  Apply
                </button>
              </form>
            )}
          </div>

          {data && (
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
              <div className="flex justify-between text-muted">
                <dt>Delivery</dt>
                <dd>Calculated at checkout</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-base font-medium">
                <dt>Total</dt>
                <dd>{taka(data.total)}</dd>
              </div>
            </dl>
          )}

          {hasUnavailable && (
            <p className="mt-4 text-xs text-red-600">
              Please remove sold out or unavailable items to continue to checkout.
            </p>
          )}

          {blocked ? (
            <button
              type="button"
              disabled
              className="mt-5 w-full bg-foreground py-3 text-sm uppercase tracking-wider text-background opacity-40"
            >
              Checkout
            </button>
          ) : (
            <Link
              href="/checkout"
              className="mt-5 block w-full bg-foreground py-3 text-center text-sm uppercase tracking-wider text-background"
            >
              Checkout
            </Link>
          )}

          <Link
            href="/shop"
            className="mt-3 block text-center text-xs uppercase tracking-wider text-muted underline"
          >
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}