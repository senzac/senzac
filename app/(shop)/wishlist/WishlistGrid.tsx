"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-store";
import { useWishlist } from "@/lib/wishlist-store";

export type WishItem = {
  id: string;
  name: string;
  slug: string;
  price: number;
  discount_price: number | null;
  image: string | null;
  variants: { id: string; label: string }[];
};

function taka(n: number) {
  return "\u09F3" + Number(n).toLocaleString("en-US");
}

function Card({
  item,
  onRemoved,
}: {
  item: WishItem;
  onRemoved: (id: string) => void;
}) {
  const cart = useCart();
  const wl = useWishlist();
  const [variantId, setVariantId] = useState(item.variants[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const hasDiscount =
    item.discount_price !== null && item.discount_price < item.price;

  async function remove() {
    setBusy(true);
    await wl.toggle(item.id);
    onRemoved(item.id);
  }

  async function moveToCart() {
    if (!variantId) return;
    setBusy(true);
    cart.add(variantId, 1);
    setDone(true);
    await wl.toggle(item.id);
    onRemoved(item.id);
  }

  return (
    <div className="text-center">
      <Link href={`/products/${item.slug}`} className="block">
        <div className="aspect-[3/4] w-full overflow-hidden bg-line">
          {item.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          )}
        </div>
        <h3 className="mt-3 text-sm font-medium uppercase tracking-wide">
          {item.name}
        </h3>
        <p className="mt-1 text-sm">
          {hasDiscount ? (
            <>
              <span className="mr-2 text-muted line-through">{taka(item.price)}</span>
              {taka(item.discount_price as number)}
            </>
          ) : (
            taka(item.price)
          )}
        </p>
      </Link>

      {item.variants.length === 0 ? (
        <p className="mt-3 text-xs uppercase tracking-wider text-muted">Sold out</p>
      ) : (
        <div className="mt-3 space-y-2">
          <select
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            className="w-full border border-line bg-white px-2 py-2 text-sm"
          >
            {item.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={moveToCart}
            disabled={busy || done}
            className="w-full bg-foreground py-2.5 text-xs uppercase tracking-wider text-background disabled:opacity-50"
          >
            {done ? "Moved to cart" : "Move to cart"}
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="mt-2 text-xs uppercase tracking-wider text-muted underline disabled:opacity-50"
      >
        Remove
      </button>
    </div>
  );
}

export default function WishlistGrid({ items }: { items: WishItem[] }) {
  const [list, setList] = useState(items);

  if (list.length === 0) {
    return (
      <div className="text-sm text-muted">
        <p className="mb-4">Your wishlist is empty.</p>
        <Link
          href="/shop"
          className="inline-block bg-foreground px-8 py-3 text-xs uppercase tracking-wider text-background"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
      {list.map((item) => (
        <Card
          key={item.id}
          item={item}
          onRemoved={(id) => setList((l) => l.filter((x) => x.id !== id))}
        />
      ))}
    </div>
  );
}