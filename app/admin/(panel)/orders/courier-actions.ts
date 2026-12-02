"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/admin";
import {
  COURIERS,
  configuredCouriers,
  createParcel,
  type CourierId,
} from "@/lib/couriers";
import { notifyOrderStatus } from "@/lib/order-emails";

export type CourierResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function sendToCourier(input: {
  orderId: string;
  provider: string;
  weight: number;
  note: string;
  markShipped: boolean;
}): Promise<CourierResult> {
  const provider = COURIERS.find((c) => c.id === input.provider);
  const weight = Number(input.weight);

  if (!UUID.test(input.orderId)) return { error: "Invalid order ID." };
  if (!provider) return { error: "Select a courier." };
  if (!configuredCouriers().includes(provider.id as CourierId)) {
    return { error: `${provider.label} is not connected yet.` };
  }
  if (!(weight >= 0.1 && weight <= 10)) {
    return { error: "Weight must be between 0.1 and 10 kg." };
  }

  const { supabase, user } = await requireStaff();

  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, order_number, customer_name, phone, address, area, district, total, status, payment_method, payment_status"
    )
    .eq("id", input.orderId)
    .maybeSingle();
  if (!order) return { error: "Order not found." };

  if (["cancelled", "payment_rejected", "delivered", "returned"].includes(order.status)) {
    return { error: "This order is closed. It cannot be sent to a courier." };
  }
  if (order.payment_method !== "cod" && order.payment_status !== "paid") {
    return { error: "Approve the payment first, then send it to a courier." };
  }

  const { data: existing } = await supabase
    .from("shipments")
    .select("id")
    .eq("order_id", order.id)
    .maybeSingle();
  if (existing) return { error: "This order was already sent to a courier." };

  const { data: items } = await supabase
    .from("order_items")
    .select("product_name, size, color, quantity")
    .eq("order_id", order.id);

  const quantity = (items ?? []).reduce((s, i) => s + Number(i.quantity), 0);
  const description = (items ?? [])
    .map((i) => `${i.product_name} (${i.color}/${i.size}) x${i.quantity}`)
    .join(", ");

  const codAmount = order.payment_method === "cod" ? Number(order.total) : 0;

  let result;
  try {
    result = await createParcel(provider.id, {
      invoice: order.order_number as string,
      name: order.customer_name as string,
      phone: order.phone as string,
      address: `${order.address}, ${order.area}, ${order.district}`,
      district: order.district as string,
      area: order.area as string,
      codAmount,
      weight,
      quantity: Math.max(1, quantity),
      note: input.note.trim().slice(0, 200),
      description,
    });
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Courier request failed.",
    };
  }

  const { error: saveError } = await supabase.from("shipments").insert({
    order_id: order.id,
    provider: provider.id,
    consignment_id: result.consignmentId,
    tracking_code: result.trackingCode,
    tracking_url: result.trackingUrl,
    cod_amount: codAmount,
    status: result.status,
    created_by: user.id,
  });

  if (saveError) {
    return {
      error: `Parcel was created at ${provider.label} (ID ${result.consignmentId}) but could not be saved here: ${saveError.message}. Do NOT send it again. Note this ID.`,
    };
  }

  if (input.markShipped && order.status !== "shipped") {
    const ref = result.trackingCode ?? result.consignmentId;
    const note = `Handed to ${provider.label}. ${
      result.trackingCode ? "Tracking" : "Consignment"
    } code: ${ref}`;

    const { error: statusError } = await supabase.rpc("set_order_status", {
      p_order_id: order.id,
      p_status: "shipped",
      p_note: note,
      p_payment_status: null,
    });

    if (!statusError) {
      after(async () => {
        await notifyOrderStatus(order.id as string, "status", note);
      });
    }
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${order.id}`);
  return { ok: true };
}