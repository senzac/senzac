"use server";

import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { calculateCart } from "@/lib/cart-pricing";
import { DISTRICTS, zoneFor } from "@/lib/bd-locations";
import { parsePaymentSettings } from "@/lib/payment-settings";
import { sendOrderConfirmation } from "@/lib/order-emails";
import { allow, clientIp, couponGate, recordHit } from "@/lib/rate-limit";
import type { CartInputItem, PricedCart } from "@/lib/cart-types";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CheckoutPriced = PricedCart & { zoneCode: string | null };

export async function priceCheckout(input: {
  items: CartInputItem[];
  couponCode?: string;
  district: string;
  area: string;
}): Promise<CheckoutPriced> {
  const zone = zoneFor(input.district, input.area);
  const gate = await couponGate(input.couponCode);

  const cart = await calculateCart({
    items: input.items,
    couponCode: gate.code,
    zoneCode: zone ?? undefined,
  });

  if (gate.code && cart.couponError) {
    await recordHit("coupon_fail", gate.ip);
  }
  if (gate.blocked) {
    cart.couponError = "Too many attempts. Please try again in a few minutes.";
  }
  return { ...cart, zoneCode: zone };
}

export type PlaceOrderInput = {
  items: CartInputItem[];
  couponCode?: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  district: string;
  area: string;
  paymentMethod: string;
  transactionId: string;
  senderNumber: string;
  expectedTotal: number;
  idempotencyKey: string;
};

export type PlaceOrderResult =
  | { ok: true; orderNumber: string }
  | { ok: false; error: string };

function normalizePhone(raw: string) {
  let p = raw.replace(/[\s-]/g, "");
  if (p.startsWith("+88")) p = p.slice(3);
  else if (p.startsWith("88") && p.length === 13) p = p.slice(2);
  return p;
}

const fail = (error: string): PlaceOrderResult => ({ ok: false, error });

export async function placeOrder(
  input: PlaceOrderInput
): Promise<PlaceOrderResult> {
  const name = String(input.name ?? "").trim();
  const phone = normalizePhone(String(input.phone ?? ""));
  const email = String(input.email ?? "").trim();
  const address = String(input.address ?? "").trim();
  const district = String(input.district ?? "");
  const area = String(input.area ?? "").trim();
  const method = String(input.paymentMethod ?? "");
  const trx = String(input.transactionId ?? "").trim().toUpperCase();
  const sender = normalizePhone(String(input.senderNumber ?? ""));

  if (name.length < 2 || name.length > 80) return fail("Please enter your full name.");
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    return fail("Please enter a valid Bangladeshi mobile number (01XXXXXXXXX).");
  }
  if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return fail("Please enter a valid email address.");
  }
  if (address.length < 5 || address.length > 300) {
    return fail("Please enter your full delivery address.");
  }
  if (!DISTRICTS.includes(district)) return fail("Please select your district.");
  if (area.length < 2 || area.length > 80) return fail("Please enter your area / thana.");
  if (!UUID.test(String(input.idempotencyKey ?? ""))) {
    return fail("Something went wrong. Please refresh and try again.");
  }

  const zone = zoneFor(district, area);
  if (!zone) return fail("Please select a valid area.");

  // Ekoi network theke ghonta-y max 8 order try
  if (!(await allow("order", await clientIp(), 8, 3600))) {
    return fail("Too many orders from your network. Please try again later.");
  }

  // Payment method enabled kina
  const supabase = await createClient();
  const { data: settingRow } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "payment")
    .maybeSingle();
  const payment = parsePaymentSettings(settingRow?.value);

  if (method !== "bkash" && method !== "nagad" && method !== "cod") {
    return fail("Please select a payment method.");
  }
  if (!payment[method].enabled) {
    return fail("This payment method is not available.");
  }

  let transactionId: string | null = null;
  let senderNumber: string | null = null;
  if (method !== "cod") {
    if (!/^[A-Z0-9]{6,20}$/.test(trx)) {
      return fail("Please enter a valid Transaction ID.");
    }
    if (sender && !/^01[3-9]\d{8}$/.test(sender)) {
      return fail("Please enter a valid sender number or leave it empty.");
    }
    transactionId = trx;
    senderNumber = sender || null;
  }

  // Price, stock, coupon: server-e abar hishab
  const cart = await calculateCart({
    items: input.items,
    couponCode: input.couponCode,
    zoneCode: zone,
  });

  if (cart.lines.length === 0 || cart.itemCount === 0) {
    return fail("Your bag is empty.");
  }
  if (cart.lines.some((l) => !l.available)) {
    return fail("Some items are sold out. Please review your bag.");
  }

  const requested = new Map<string, number>();
  for (const it of input.items ?? []) {
    requested.set(it.variantId, (requested.get(it.variantId) ?? 0) + it.quantity);
  }
  for (const l of cart.lines) {
    if (l.quantity < (requested.get(l.variantId) ?? 0)) {
      return fail("Stock changed. Please review your bag.");
    }
  }

  if (input.couponCode && cart.couponError) return fail(cart.couponError);
  if (cart.deliveryCharge === null) {
    return fail("Delivery is not available for this area right now.");
  }
  if (Math.abs(cart.total - Number(input.expectedTotal)) > 0.5) {
    return fail("Prices have changed. Please review your total and try again.");
  }

  const admin = createAdminClient();

  // Spam rokhar jonno: 10 minute-e ekoi number theke max 5 order
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("phone", phone)
    .gte("created_at", since);
  if ((count ?? 0) >= 5) {
    return fail("Too many orders in a short time. Please try again later.");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const items = cart.lines
    .filter((l) => l.available)
    .sort((a, b) => a.variantId.localeCompare(b.variantId))
    .map((l) => ({
      variant_id: l.variantId,
      quantity: l.quantity,
      unit_price: l.unitPrice,
    }));

  const { data, error } = await admin.rpc("place_order", {
    p_user_id: user?.id ?? null,
    p_idempotency_key: input.idempotencyKey,
    p_customer_name: name,
    p_phone: phone,
    p_email: email || null,
    p_address: address,
    p_district: district,
    p_area: area,
    p_zone_code: zone,
    p_subtotal: cart.subtotal,
    p_bundle_discount: cart.bundleDiscount,
    p_coupon_code: cart.couponCode,
    p_coupon_discount: cart.couponDiscount,
    p_delivery_charge: cart.deliveryCharge,
    p_total: cart.total,
    p_payment_method: method,
    p_transaction_id: transactionId,
    p_sender_number: senderNumber,
    p_items: items,
  });

  if (error) {
    const msg = error.message ?? "";
    if (msg.includes("OUT_OF_STOCK")) {
      return fail("Sorry, some items just sold out. Please review your bag.");
    }
    if (msg.includes("COUPON_LIMIT")) {
      return fail("You have already used this coupon the maximum number of times.");
    }
    if (msg.includes("COUPON_INVALID")) {
      return fail("This coupon is no longer valid.");
    }
    if (error.code === "23505") {
      return fail("This Transaction ID has already been used.");
    }
    console.error("place_order failed:", error);
    return fail("Could not place your order. Please try again.");
  }

  const row = Array.isArray(data) ? data[0] : data;
  const orderNumber = row?.out_order_number as string | undefined;
  if (!orderNumber) return fail("Could not place your order. Please try again.");

  // Email pathano (response-er por, customer-ke wait korte hobe na)
  if (email) {
    const emailData = {
      orderNumber,
      name,
      paymentMethod: method,
      transactionId,
      items: cart.lines
        .filter((l) => l.available)
        .map((l) => ({
          name: l.name,
          size: l.size,
          color: l.color,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
        })),
      subtotal: cart.subtotal,
      bundleDiscount: cart.bundleDiscount,
      couponDiscount: cart.couponDiscount,
      deliveryCharge: cart.deliveryCharge,
      total: cart.total,
      address,
      area,
      district,
    };
    after(async () => {
      await sendOrderConfirmation(email, emailData);
    });
  }

  return { ok: true, orderNumber };
}