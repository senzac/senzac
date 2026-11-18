"use client";

import { useWishlist } from "@/lib/wishlist-store";

export default function WishlistButton({
  productId,
  variant = "icon",
  className = "",
}: {
  productId: string;
  variant?: "icon" | "full";
  className?: string;
}) {
  const wl = useWishlist();
  const active = wl.has(productId);

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={() => wl.toggle(productId)}
        className="w-full border border-line py-3 text-sm uppercase tracking-wider hover:bg-white"
      >
        {active ? "Remove from Wishlist" : "Add to Wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => wl.toggle(productId)}
      aria-label={active ? "Remove from wishlist" : "Add to wishlist"}
      className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/90 hover:bg-white ${className}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 20s-7-4.4-9-9.2C1.6 7.3 3.8 4 7 4c2 0 3.4 1 5 3 1.6-2 3-3 5-3 3.2 0 5.4 3.3 4 6.8C19 15.6 12 20 12 20z" />
      </svg>
    </button>
  );
}