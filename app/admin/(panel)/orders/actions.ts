"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireStaff } from "@/lib/admin";
import { notifyOrderStatus } from "@/lib/order-emails";
import { notifyRestockForOrder } from "@/lib/stock-notify";

export type OrderResult = { error?: string; ok?: boolean; deleted?: number };

type Kind = "payment_approved" | "payment_rejected" | "status";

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
  paymentStatus: string | null,
  kind: Kind
): Promise<OrderResult> {
  if (!UUID.test(orderId)) return { error: "Invalid order ID." };
  const cleanNote = note.trim().slice(0, 300);
  const { supabase } = await requireStaff();

  const { error } = await supabase.rpc("set_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_note: cleanNote || null,
    p_payment_status: paymentStatus,
  });

  if (error) {
    if (error.message.includes("ORDER_CLOSED")) {
      return { error: "A cancelled or rejected order cannot be reopened." };
    }
    return { error: "Could not update: " + error.message };
  }

  // Customer-ke email, ar stock ferot ashle "back in stock" email
  after(async () => {
    await notifyOrderStatus(orderId, kind, cleanNote);
    if (status === "cancelled" || status === "payment_rejected") {
      await notifyRestockForOrder(orderId);
    }
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true };
}

export async function updateOrderStatus(
  orderId: string,
  status: string,
  note: string
): Promise<OrderResult> {
  if (!STATUSES.includes(status)) return { error: "Invalid status." };
  return run(orderId, status, note, null, "status");
}

export async function approvePayment(orderId: string): Promise<OrderResult> {
  return run(
    orderId,
    "confirmed",
    "Payment verified by admin.",
    "paid",
    "payment_approved"
  );
}

export async function rejectPayment(
  orderId: string,
  note: string
): Promise<OrderResult> {
  return run(
    orderId,
    "payment_rejected",
    note || "Payment could not be verified.",
    "rejected",
    "payment_rejected"
  );
}

// Shudhu Admin: ekta order puro muche fela
export async function deleteOrder(orderId: string): Promise<OrderResult> {
  if (!UUID.test(orderId)) return { error: "Invalid order ID." };
  const { supabase } = await requireAdmin();

  const { error } = await supabase.rpc("admin_delete_order", {
    p_order_id: orderId,
  });
  if (error) return { error: "Could not delete: " + error.message };

  revalidatePath("/admin", "layout");
  return { ok: true };
}

// Shudhu Admin: shob order muche fela (test data)
export async function clearAllOrders(confirm: string): Promise<OrderResult> {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase.rpc("admin_clear_orders", {
    p_confirm: confirm,
  });
  if (error) {
    if (error.message.includes("NOT_CONFIRMED")) {
      return { error: "Confirmation text did not match." };
    }
    return { error: "Could not clear orders: " + error.message };
  }

  revalidatePath("/admin", "layout");
  const deleted = Number(
    (data as { orders_deleted?: number } | null)?.orders_deleted ?? 0
  );
  return { ok: true, deleted };
}