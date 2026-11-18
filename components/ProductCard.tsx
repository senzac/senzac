"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import WishlistButton from "@/components/WishlistButton";

export type CardProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  discount_price: number | null;
  front_image_url: string | null;
  back_image_url: string | null;
};

function taka(n: number) {
  return "\u09F3" + Number(n).toLocaleString("en-US");
}

export default function ProductCard({ product }: { product: CardProduct }) {
  const [showFront, setShowFront] = useState(false);
  const isTouch = useRef(false);

  const back = product.back_image_url ?? product.front_image_url;
  const front = product.front_image_url ?? product.back_image_url;
  const hasDiscount =
    product.discount_price !== null && product.discount_price < product.price;

  return (
    <div className="relative text-center">
      <Link
        href={`/products/${product.slug}`}
        className="block bg-background"
        onPointerDown={(e) => {
          isTouch.current = e.pointerType !== "mouse";
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setShowFront(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setShowFront(false);
        }}
        onClick={(e) => {
          // Mobile: tap = image switch, naam/price e tap korle page khulbe
          if (isTouch.current) {
            e.preventDefault();
            setShowFront((v) => !v);
          }
        }}
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-background">
          {back && front ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={back}
                alt={`${product.name} back`}
                className={`absolute inset-0 h-full w-full object-cover ${
                  showFront ? "invisible" : "visible"
                }`}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={front}
                alt={`${product.name} front`}
                className={`absolute inset-0 h-full w-full object-cover ${
                  showFront ? "visible" : "invisible"
                }`}
              />
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-line text-xs text-muted">
              No image
            </div>
          )}
        </div>
      </Link>

      <WishlistButton
        productId={product.id}
        className="absolute right-2 top-2 z-10"
      />

      <Link href={`/products/${product.slug}`} className="mt-3 block">
        <h3 className="text-sm font-medium uppercase tracking-wide">
          {product.name}
        </h3>
        <p className="mt-1 text-sm">
          {hasDiscount ? (
            <>
              <span className="mr-2 text-muted line-through">
                {taka(product.price)}
              </span>
              <span>{taka(product.discount_price as number)}</span>
            </>
          ) : (
            <span>{taka(product.price)}</span>
          )}
        </p>
      </Link>
    </div>
  );
}