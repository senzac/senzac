"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-store";

export default function CartLink() {
  const { count, ready } = useCart();

  return (
    <Link
      href="/cart"
      aria-label="Shopping bag"
      className="relative transition-opacity hover:opacity-60"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 8h14l-1 12H6L5 8z" />
        <path d="M9 8V6a3 3 0 016 0v2" />
      </svg>
      {ready && count > 0 && (
        <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background ring-1 ring-white/60">
          {count}
        </span>
      )}
    </Link>
  );
}