"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type OrderResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUSES = [
  "confirmed",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "returned",
];

async function run(
  orderId: string,
  status: string,
  note: string,
  paymentStatus: string | null
): Promise<OrderResult> {
  if (!UUID.test(orderId)) return { error: "Order ID thik na." };
  const cleanNote = note.trim().slice(0, 300);
  const { supabase } = await requireAdmin();

  const { error } = await supabase.rpc("set_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_note: cleanNote || null,
    p_payment_status: paymentStatus,
  });

  if (error) {
    if (error.message.includes("ORDER_CLOSED")) {
      return { error: "Cancelled/rejected order abar chalu kora jay na." };
    }
    return { error: "Update hoy ni: " + error.message };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true };
}

export async function updateOrderStatus(
  orderId: string,
  status: string,
  note: string
): Promise<OrderResult> {
  if (!STATUSES.includes(status)) return { error: "Status thik na." };
  return run(orderId, status, note, null);
}

export async function approvePayment(orderId: string): Promise<OrderResult> {
  return run(orderId, "confirmed", "Payment verified by admin.", "paid");
}

export async function rejectPayment(
  orderId: string,
  note: string
): Promise<OrderResult> {
  return run(
    orderId,
    "payment_rejected",
    note || "Payment could not be verified.",
    "rejected"
  );
}