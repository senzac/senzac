"use server";

import { calculateCart } from "@/lib/cart-pricing";
import { couponGate, recordHit } from "@/lib/rate-limit";
import type { CartInputItem, PricedCart } from "@/lib/cart-types";

export async function priceCart(input: {
  items: CartInputItem[];
  couponCode?: string;
}): Promise<PricedCart> {
  const gate = await couponGate(input.couponCode);

  const cart = await calculateCart({
    items: input.items,
    couponCode: gate.code,
  });

  if (gate.code && cart.couponError) {
    await recordHit("coupon_fail", gate.ip);
  }
  if (gate.blocked) {
    cart.couponError = "Too many attempts. Please try again in a few minutes.";
  }
  return cart;
}