"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-store";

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
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium uppercase tracking-wider">
        {title}
        <span className="text-lg group-open:hidden">+</span>
        <span className="hidden text-lg group-open:inline">&minus;</span>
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
  const mainImg = side === "front" ? frontImg ?? backImg : backImg ?? frontImg;

  const hasDiscount =
    product.discount_price !== null && product.discount_price < product.price;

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {/* Gallery */}
        <div>
          <div className="aspect-[3/4] w-full overflow-hidden bg-background">
            {mainImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mainImg}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-line text-xs text-muted">
                No image
              </div>
            )}
          </div>
          <div className="mt-3 flex gap-3">
            {(
              [
                ["front", frontImg],
                ["back", backImg],
              ] as const
            ).map(([key, img]) =>
              img ? (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSide(key)}
                  aria-label={`Show ${key}`}
                  className={`h-24 w-20 overflow-hidden border ${
                    side === key ? "border-foreground" : "border-line"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img}
                    alt={`${product.name} ${key}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ) : null
            )}
          </div>
        </div>

        {/* Details */}
        <div>
          <h1 className="text-2xl font-semibold uppercase tracking-wide md:text-3xl">
            {product.name}
          </h1>

          <p className="mt-3 text-lg">
            {hasDiscount ? (
              <>
                <span className="mr-3 text-muted line-through">
                  {taka(product.price)}
                </span>
                <span>{taka(product.discount_price as number)}</span>
              </>
            ) : (
              <span>{taka(product.price)}</span>
            )}
          </p>

          {variants.length === 0 ? (
            <p className="mt-8 text-sm uppercase tracking-wider text-muted">
              Not available yet
            </p>
          ) : (
            <>
              {/* Color */}
              <div className="mt-8">
                <p className="mb-2 text-sm uppercase tracking-wider">
                  Color: <span className="text-muted">{color}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => selectColor(c)}
                      className={`border px-4 py-2 text-sm ${
                        c === color
                          ? "border-foreground bg-foreground text-background"
                          : "border-line"
                      } ${colorHasStock(c) ? "" : "text-muted line-through"}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size */}
              <div className="mt-6">
                <p className="mb-2 text-sm uppercase tracking-wider">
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
                      className={`min-w-12 border px-4 py-2 text-sm ${
                        s === size
                          ? "border-foreground bg-foreground text-background"
                          : "border-line"
                      } ${sizeHasStock(s) ? "" : "text-muted line-through"}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stock status */}
              <p className="mt-4 text-sm font-medium uppercase tracking-wider">
                {!variant
                  ? "This combination is not available"
                  : inStock
                  ? variant.stock <= 5
                    ? `Only ${variant.stock} left`
                    : "In stock"
                  : "Sold Out"}
              </p>

              {/* Quantity */}
              <div className="mt-6 flex items-center gap-4">
                <span className="text-sm uppercase tracking-wider">Quantity</span>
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
            <div className="mt-8 border border-line p-4">
              <p className="mb-2 text-sm font-medium uppercase tracking-wider">
                Bundle offers
              </p>
              <ul className="space-y-1 text-sm">
                {bundles.map((b) => (
                  <li key={b.id} className="flex justify-between">
                    <span>
                      Buy {b.quantity}
                      {b.name ? ` - ${b.name}` : ""}
                    </span>
                    <span className="font-medium">{taka(b.total_price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Buttons */}
          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={addToCart}
              disabled={!inStock}
              className="w-full bg-foreground py-3 text-sm uppercase tracking-wider text-background disabled:opacity-40"
            >
              {inStock || !variant ? "Add to Cart" : "Sold Out"}
            </button>
            <button
              type="button"
              onClick={buyNow}
              disabled={!inStock}
              className="w-full border border-foreground py-3 text-sm uppercase tracking-wider disabled:opacity-40"
            >
              Buy Now
            </button>
            <button
              type="button"
              disabled
              className="w-full border border-line py-3 text-sm uppercase tracking-wider opacity-40"
            >
              Add to Wishlist
            </button>

            {added && (
              <p className="text-sm">
                Added to your cart.{" "}
                <Link href="/cart" className="underline">
                  View cart
                </Link>
              </p>
            )}
          </div>

          {/* Info sections */}
          <div className="mt-10 border-t border-line">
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
    </div>
  );
}