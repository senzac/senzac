"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { allow, clientIp } from "@/lib/rate-limit";
import { normalizePhone } from "@/lib/phone";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ReviewInput = {
  productId: string;
  name: string;
  rating: number;
  comment: string;
  orderNumber: string;
  phone: string;
  website?: string;
};

export async function submitReview(
  input: ReviewInput
): Promise<{ ok?: boolean; error?: string; message?: string }> {
  // Bot dhorar jonno lukano field
  if (input.website) return { ok: true, message: "Thank you!" };

  const name = String(input.name ?? "").trim();
  const comment = String(input.comment ?? "").trim();
  const rating = Number(input.rating);
  const orderNumber = String(input.orderNumber ?? "").trim().toUpperCase();
  const phone = normalizePhone(String(input.phone ?? ""));

  if (!UUID.test(String(input.productId))) return { error: "Invalid product." };
  if (name.length < 2 || name.length > 60) {
    return { error: "Please enter your name." };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: "Please select a star rating." };
  }
  if (comment.length > 800) {
    return { error: "Review is too long (800 characters max)." };
  }

  if (!(await allow("review", await clientIp(), 5, 3600))) {
    return { error: "Too many reviews. Please try again later." };
  }

  const admin = createAdminClient();

  const { data: product } = await admin
    .from("products")
    .select("id")
    .eq("id", input.productId)
    .eq("is_active", true)
    .eq("is_archived", false)
    .maybeSingle();
  if (!product) return { error: "Product not found." };

  // Verified buyer: Order ID + phone mille, order delivered, ei product ache
  let verifiedOrder: string | null = null;
  if (orderNumber || input.phone.trim()) {
    if (
      !/^SZ-[A-Z0-9]{8}$/.test(orderNumber) ||
      !/^01[3-9]\d{8}$/.test(phone)
    ) {
      return {
        error:
          "Please check your Order ID and phone number, or leave them empty.",
      };
    }

    const { data: order } = await admin
      .from("orders")
      .select("id")
      .eq("order_number", orderNumber)
      .eq("phone", phone)
      .eq("status", "delivered")
      .maybeSingle();

    if (order) {
      const { data: item } = await admin
        .from("order_items")
        .select("id")
        .eq("order_id", order.id)
        .eq("product_id", input.productId)
        .limit(1);
      if (item && item.length > 0) verifiedOrder = orderNumber;
    }

    if (!verifiedOrder) {
      return {
        error:
          "We could not verify this order. It must be delivered and include this product. You can also leave the Order ID empty.",
      };
    }
  }

  const { error } = await admin.from("reviews").insert({
    product_id: input.productId,
    name,
    rating,
    comment: comment || null,
    status: "pending",
    is_verified: !!verifiedOrder,
    order_number: verifiedOrder,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "You have already reviewed this product for this order." };
    }
    return { error: "Could not save your review. Please try again." };
  }

  return {
    ok: true,
    message: "Thank you! Your review will appear after approval.",
  };
}