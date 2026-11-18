"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";

export type TrackedOrder = {
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  customerName: string;
  district: string;
  area: string;
  subtotal: number;
  bundleDiscount: number;
  couponDiscount: number;
  deliveryCharge: number;
  total: number;
  items: {
    name: string;
    size: string;
    color: string;
    quantity: number;
    unitPrice: number;
    image: string | null;
  }[];
  history: { status: string; note: string | null; createdAt: string }[];
};

export type TrackResult =
  | { ok: true; order: TrackedOrder }
  | { ok: false; error: string };

const NOT_FOUND: TrackResult = {
  ok: false,
  error: "Order not found. Please check your Order ID and phone number.",
};

export async function trackOrder(
  orderRaw: string,
  phoneRaw: string
): Promise<TrackResult> {
  const orderNumber = String(orderRaw ?? "").trim().toUpperCase();
  const phone = normalizePhone(String(phoneRaw ?? ""));

  if (!/^SZ-[A-Z0-9]{8}$/.test(orderNumber) || !/^01[3-9]\d{8}$/.test(phone)) {
    return NOT_FOUND;
  }

  const h = await headers();
  const ip =
    (h.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    h.get("x-real-ip") ||
    "unknown";

  const admin = createAdminClient();

  // 10 minute-e 10-ta bhul try-r beshi hole block
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("tracking_attempts")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("created_at", since);

  if ((count ?? 0) >= 10) {
    return {
      ok: false,
      error: "Too many attempts. Please try again in a few minutes.",
    };
  }

  const { data: order } = await admin
    .from("orders")
    .select(
      "id, order_number, status, payment_method, payment_status, created_at, customer_name, district, area, subtotal, bundle_discount, coupon_discount, delivery_charge, total"
    )
    .eq("order_number", orderNumber)
    .eq("phone", phone)
    .maybeSingle();

  if (!order) {
    await admin.from("tracking_attempts").insert({ ip });
    await admin
      .from("tracking_attempts")
      .delete()
      .lt("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
    return NOT_FOUND;
  }

  const { data: items } = await admin
    .from("order_items")
    .select("product_name, size, color, quantity, unit_price, image_url")
    .eq("order_id", order.id);

  const { data: history } = await admin
    .from("order_status_history")
    .select("status, note, created_at")
    .eq("order_id", order.id)
    .order("created_at", { ascending: true });

  return {
    ok: true,
    order: {
      orderNumber: order.order_number as string,
      status: order.status as string,
      paymentMethod: order.payment_method as string,
      paymentStatus: order.payment_status as string,
      createdAt: order.created_at as string,
      customerName: order.customer_name as string,
      district: order.district as string,
      area: order.area as string,
      subtotal: Number(order.subtotal),
      bundleDiscount: Number(order.bundle_discount),
      couponDiscount: Number(order.coupon_discount),
      deliveryCharge: Number(order.delivery_charge),
      total: Number(order.total),
      items: (items ?? []).map((i) => ({
        name: i.product_name as string,
        size: i.size as string,
        color: i.color as string,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unit_price),
        image: (i.image_url as string | null) ?? null,
      })),
      history: (history ?? []).map((h2) => ({
        status: h2.status as string,
        note: (h2.note as string | null) ?? null,
        createdAt: h2.created_at as string,
      })),
    },
  };
}