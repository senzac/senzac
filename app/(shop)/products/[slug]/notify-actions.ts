"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { allow, clientIp } from "@/lib/rate-limit";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribeBackInStock(
  variantId: string,
  emailRaw: string
): Promise<{ ok?: boolean; error?: string }> {
  const email = String(emailRaw ?? "").trim().toLowerCase();

  if (!UUID.test(String(variantId))) return { error: "Invalid item." };
  if (!EMAIL.test(email) || email.length > 120) {
    return { error: "Please enter a valid email address." };
  }

  if (!(await allow("notify", await clientIp(), 10, 3600))) {
    return { error: "Too many requests. Please try again later." };
  }

  const admin = createAdminClient();

  const { data: v } = await admin
    .from("product_variants")
    .select("id, stock, is_active")
    .eq("id", variantId)
    .maybeSingle();

  if (!v || !v.is_active) return { error: "This item is not available." };
  if (Number(v.stock) > 0) {
    return { error: "Good news, this item is in stock now!" };
  }

  const { error } = await admin
    .from("stock_notifications")
    .upsert(
      { variant_id: variantId, email, notified_at: null },
      { onConflict: "variant_id,email" }
    );

  if (error) return { error: "Could not save. Please try again." };
  return { ok: true };
}