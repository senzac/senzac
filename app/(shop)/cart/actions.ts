"use server";

import { calculateCart } from "@/lib/cart-pricing";
import type { CartInputItem, PricedCart } from "@/lib/cart-types";

export async function priceCart(input: {
  items: CartInputItem[];
  couponCode?: string;
}): Promise<PricedCart> {
  return calculateCart({
    items: input.items,
    couponCode: input.couponCode,
  });
}