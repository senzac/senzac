"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-store";
import WishlistButton from "@/components/WishlistButton";
import PaymentBadges from "@/components/PaymentBadges";

export type ViewVariant = {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  front_image_url: string | null;
  back_image_url: string | null;
};

export type ViewBundle = {
  id: string;
  name: string;
  quantity: number;
  total_price: number;
};

export type ViewProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  discount_price: number | null;
  front_image_url: string | null;
  back_image_url: string | null;
  size_chart: unknown;
};

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

function taka(n: number) {
  return "\u09F3" + Number(n).toLocaleString("en-US");
}

function sizeRank(s: string) {
  const i = SIZE_ORDER.indexOf(s);
  return i === -1 ? 99 : i;
}

function SizeChartTable({ chart }: { chart: unknown }) {
  const c = chart as {
    unit?: string;
    columns?: unknown;
    rows?: unknown;
  } | null;

  if (
    !c ||
    !Array.isArray(c.columns) ||
    !Array.isArray(c.rows) ||
    c.rows.length === 0
  ) {
    return <p className="text-sm text-muted">Size chart will be added soon.</p>;
  }

  const columns = c.columns as string[];
  const rows = c.rows as { size: string; values: string[] }[];

  return (
    <div className="overflow-x-auto">
      <p className="mb-2 text-xs text-muted">
        Measurements in {c.unit === "cm" ? "centimeters" : "inches"}
      </p>
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs uppercase text-muted">
          <tr>
            <th className="py-2 pr-4">Size</th>
            {columns.map((col) => (
              <th key={col} className="py-2 pr-4">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.size} className="border-b border-line last:border-0">
              <td className="py-2 pr-4 font-medium">{r.size}</td>
              {r.values.map((v, i) => (
                <td key={i} className="py-2 pr-4">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Accordion({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group border-b border-line py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium uppercase tracking-[0.18em]">
        {title}
        <span className="text-lg transition-transform duration-300 group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="mt-3 text-sm leading-6 text-muted">{children}</div>
    </details>
  );
}

export default function ProductView({
  product,
  variants,
  bundles,
}: {
  product: ViewProduct;
  variants: ViewVariant[];
  bundles: ViewBundle[];
}) {
  const router = useRouter();
  const cart = useCart();

  const colors = Array.from(new Set(variants.map((v) => v.color)));
  const initial = variants.find((v) => v.stock > 0) ?? variants[0];

  const [size, setSize] = useState(initial?.size ?? "");
  const [color, setColor] = useState(initial?.color ?? "");
  const [qty, setQty] = useState(1);
  const [side, setSide] = useState<"front" | "back">("front");
  const [added, setAdded] = useState(false);
  const [showBar, setShowBar] = useState(false);

  const buttonsRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  // Mobile-e button-gulo screen-er upor-e chole gele sticky bar
  useEffect(() => {
    const el = buttonsRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const sizes = Array.from(
    new Set(variants.filter((v) => v.color === color).map((v) => v.size))
  ).sort((a, b) => sizeRank(a) - sizeRank(b));

  const variant = variants.find((v) => v.size === size && v.color === color);
  const inStock = !!variant && variant.stock > 0;
  const maxQty = variant ? Math.max(1, Math.min(variant.stock, 10)) : 1;

  const colorVariant = variants.find(
    (v) => v.color === color && (v.front_image_url || v.back_image_url)
  );
  const frontImg = colorVariant?.front_image_url ?? product.front_image_url;
  const backImg = colorVariant?.back_image_url ?? product.back_image_url;

  const images = (
    [
      { key: "front", src: frontImg },
      { key: "back", src: backImg },
    ] as { key: "front" | "back"; src: string | null }[]
  ).filter((i): i is { key: "front" | "back"; src: string } => !!i.src);

  const activeKey = images.some((i) => i.key === side)
    ? side
    : images[0]?.key ?? "front";

  const hasDiscount =
    product.discount_price !== null && product.discount_price < product.price;
  const percent = hasDiscount
    ? Math.round(
        ((product.price - (product.discount_price as number)) / product.price) *
          100
      )
    : 0;
  const currentPrice = hasDiscount
    ? (product.discount_price as number)
    : product.price;

  const sizeHasStock = (s: string) =>
    variants.some((v) => v.size === s && v.color === color && v.stock > 0);
  const colorHasStock = (c: string) =>
    variants.some((v) => v.color === c && v.stock > 0);

  function selectColor(c: string) {
    const next =
      variants.find((v) => v.color === c && v.size === size) ??
      variants.find((v) => v.color === c && v.stock > 0) ??
      variants.find((v) => v.color === c);
    setColor(c);
    if (next) setSize(next.size);
    setQty(1);
    setAdded(false);
  }

  function addToCart() {
    if (!variant || !inStock) return;
    cart.add(variant.id, qty);
    setAdded(true);
  }

  function buyNow() {
    if (!variant || !inStock) return;
    cart.add(variant.id, qty);
    router.push("/checkout");
  }

  function onTouchStart(e: React.TouchEvent) {
    touchX.current = e.touches[0].clientX;
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touchX.current;
    touchX.current = null;
    if (start === null || images.length < 2) return;
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) > 40) {
      setSide(activeKey === "front" ? "back" : "front");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
      <nav className="mb-5 text-[11px] uppercase tracking-[0.18em] text-muted">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/shop" className="hover:text-foreground">
          Shop
        </Link>{" "}
        / <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:gap-14">
        {/* Gallery */}
        <div className="flex flex-col gap-3 md:flex-row-reverse">
          <div
            className="relative aspect-[3/4] w-full overflow-hidden bg-line"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            {images.length === 0 ? (
              <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                No image
              </div>
            ) : (
              images.map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img.key}
                  src={img.src}
                  alt={`${product.name} ${img.key}`}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                    activeKey === img.key ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))
            )}

            {percent > 0 && (
              <span className="absolute left-0 top-4 bg-foreground px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-background">
                -{percent}%
              </span>
            )}

            {images.length > 1 && (
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 md:hidden">
                {images.map((img) => (
                  <span
                    key={img.key}
                    className={`h-[3px] rounded-full transition-all ${
                      activeKey === img.key ? "w-6 bg-white" : "w-3 bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 md:flex-col">
              {images.map((img) => (
                <button
                  key={img.key}
                  type="button"
                  onClick={() => setSide(img.key)}
                  aria-label={`Show ${img.key}`}
                  className={`h-24 w-20 overflow-hidden border transition-colors ${
                    activeKey === img.key ? "border-foreground" : "border-line"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="md:sticky md:top-6 md:self-start">
          <h1 className="text-xl font-medium uppercase tracking-[0.1em] md:text-2xl">
            {product.name}
          </h1>

          <p className="mt-3 text-lg">
            {hasDiscount ? (
              <>
                <span className="mr-3 text-muted line-through">
                  {taka(product.price)}
                </span>
                <span className="font-medium">{taka(currentPrice)}</span>
              </>
            ) : (
              <span className="font-medium">{taka(product.price)}</span>
            )}
          </p>

          <div className="mt-5 border-t border-foreground" />

          {variants.length === 0 ? (
            <p className="mt-8 text-sm uppercase tracking-wider text-muted">
              Not available yet
            </p>
          ) : (
            <>
              {/* Color */}
              <div className="mt-6">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em]">
                  Color: <span className="text-muted">{color}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => selectColor(c)}
                      className={`border px-4 py-2 text-xs uppercase tracking-wider transition-colors ${
                        c === color
                          ? "border-foreground bg-foreground text-background"
                          : "border-line hover:border-foreground"
                      } ${colorHasStock(c) ? "" : "text-muted line-through"}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size */}
              <div className="mt-6">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em]">
                  Size: <span className="text-muted">{size}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSize(s);
                        setQty(1);
                        setAdded(false);
                      }}
                      className={`min-w-12 border px-4 py-2 text-xs uppercase tracking-wider transition-colors ${
                        s === size
                          ? "border-foreground bg-foreground text-background"
                          : "border-line hover:border-foreground"
                      } ${sizeHasStock(s) ? "" : "text-muted line-through"}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stock status */}
              <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.2em]">
                {!variant
                  ? "This combination is not available"
                  : inStock
                  ? variant.stock <= 5
                    ? `Only ${variant.stock} left`
                    : "In stock"
                  : "Sold Out"}
              </p>

              {/* Quantity */}
              <div className="mt-5 flex items-center gap-4">
                <span className="text-[11px] uppercase tracking-[0.2em]">
                  Quantity
                </span>
                <div className="flex items-center border border-line">
                  <button
                    type="button"
                    onClick={() => {
                      setQty((q) => Math.max(1, q - 1));
                      setAdded(false);
                    }}
                    disabled={!inStock}
                    className="h-10 w-10 text-lg disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    &minus;
                  </button>
                  <span className="w-10 text-center text-sm">{qty}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setQty((q) => Math.min(maxQty, q + 1));
                      setAdded(false);
                    }}
                    disabled={!inStock}
                    className="h-10 w-10 text-lg disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Bundle offers */}
          {bundles.length > 0 && (
            <div className="mt-6 border border-line bg-white p-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em]">
                Bundle offers
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {bundles.map((b) => (
                  <div
                    key={b.id}
                    className="border border-line px-3 py-2 text-center"
                  >
                    <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                      Buy {b.quantity}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {taka(b.total_price)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Buttons */}
          <div ref={buttonsRef} className="mt-6 space-y-3">
            <button
              type="button"
              onClick={addToCart}
              disabled={!inStock}
              className="w-full bg-foreground py-3.5 text-xs uppercase tracking-[0.2em] text-background transition-opacity hover:opacity-85 disabled:opacity-40"
            >
              {inStock || !variant ? "Add to Cart" : "Sold Out"}
            </button>
            <button
              type="button"
              onClick={buyNow}
              disabled={!inStock}
              className="w-full border border-foreground py-3.5 text-xs uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background disabled:opacity-40"
            >
              Buy Now
            </button>
            <WishlistButton productId={product.id} variant="full" />

            {added && (
              <p className="fade-in text-sm">
                Added to your cart.{" "}
                <Link href="/cart" className="underline">
                  View cart
                </Link>
              </p>
            )}
          </div>

          {/* Trust */}
          <div className="mt-6 space-y-4 border-t border-line pt-5">
            <PaymentBadges label="Pay with" size="sm" />
            <ul className="space-y-1.5 text-xs text-muted">
              <li>Cash on Delivery available</li>
              <li>Delivery all over Bangladesh</li>
              <li>Track your order anytime</li>
            </ul>
          </div>

          {/* Info sections */}
          <div className="mt-8 border-t border-line">
            <Accordion title="Product Details">
              {product.description ? (
                <p className="whitespace-pre-line">{product.description}</p>
              ) : (
                <p>Details will be added soon.</p>
              )}
            </Accordion>
            <Accordion title="Size & Fit">
              <p>Please check the Size Chart for exact measurements.</p>
            </Accordion>
            <Accordion title="Size Chart">
              <SizeChartTable chart={product.size_chart} />
            </Accordion>
            <Accordion title="Shipping Information">
              <p>
                Delivery charge depends on your delivery area and is shown at
                checkout. See our{" "}
                <Link href="/policies/shipping" className="underline">
                  Shipping Policy
                </Link>
                .
              </p>
            </Accordion>
            <Accordion title="Return Policy">
              <p>
                See our{" "}
                <Link href="/policies/returns" className="underline">
                  Return and Refund Policy
                </Link>
                .
              </p>
            </Accordion>
          </div>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white px-4 pt-3 transition-transform duration-500 md:hidden ${
          showBar ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        aria-hidden={!showBar}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] uppercase tracking-[0.12em] text-muted">
            {product.name}
          </p>
          <p className="text-sm font-semibold">{taka(currentPrice)}</p>
        </div>
        <button
          type="button"
          onClick={addToCart}
          disabled={!inStock}
          tabIndex={showBar ? 0 : -1}
          className="bg-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-background disabled:opacity-40"
        >
          {inStock || !variant ? (added ? "Added" : "Add to Cart") : "Sold Out"}
        </button>
      </div>
    </div>
  );
}