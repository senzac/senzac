"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type CouponResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Parsed =
  | { error: string }
  | {
      values: {
        code: string;
        discount_type: "percentage" | "fixed";
        discount_value: number;
        min_order_amount: number;
        expires_at: string | null;
        usage_limit: number | null;
        per_customer_limit: number | null;
        is_active: boolean;
      };
    };

function optionalInt(v: FormDataEntryValue | null): number | null | "bad" {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 ? n : "bad";
}

function parse(fd: FormData): Parsed {
  const code = String(fd.get("code") ?? "").trim().toUpperCase();
  const type = String(fd.get("discount_type") ?? "");
  const value = Number(fd.get("discount_value"));
  const min = Number(String(fd.get("min_order_amount") ?? "").trim() || 0);
  const expiresRaw = String(fd.get("expires_at") ?? "").trim();

  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
    return { error: "Code must be 3-30 characters: A-Z, 0-9, - and _ only." };
  }
  if (type !== "percentage" && type !== "fixed") {
    return { error: "Invalid discount type." };
  }
  if (!Number.isFinite(value) || value <= 0) {
    return { error: "Discount value must be greater than 0." };
  }
  if (type === "percentage" && value > 100) {
    return { error: "Percentage cannot be more than 100." };
  }
  if (!Number.isFinite(min) || min < 0) {
    return { error: "Please enter a valid minimum order amount." };
  }

  let expires: string | null = null;
  if (expiresRaw) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(expiresRaw)) {
      return { error: "Invalid expiry date." };
    }
    // Bangladesh time (UTC+6) hishebe
    const d = new Date(`${expiresRaw}:00+06:00`);
    if (Number.isNaN(d.getTime())) return { error: "Invalid expiry date." };
    expires = d.toISOString();
  }

  const usage = optionalInt(fd.get("usage_limit"));
  const per = optionalInt(fd.get("per_customer_limit"));
  if (usage === "bad") return { error: "Usage limit must be a whole number, 1 or more." };
  if (per === "bad") {
    return { error: "Per-customer limit must be a whole number, 1 or more." };
  }

  return {
    values: {
      code,
      discount_type: type,
      discount_value: value,
      min_order_amount: min,
      expires_at: expires,
      usage_limit: usage,
      per_customer_limit: per,
      is_active: fd.get("is_active") === "on",
    },
  };
}

export async function createCoupon(fd: FormData): Promise<CouponResult> {
  const { supabase } = await requireAdmin();
  const p = parse(fd);
  if ("error" in p) return { error: p.error };

  const { error } = await supabase.from("coupons").insert(p.values);
  if (error) {
    if (error.code === "23505") return { error: "This code already exists." };
    return { error: "Could not save: " + error.message };
  }

  revalidatePath("/admin/coupons");
  return { ok: true };
}

export async function updateCoupon(
  id: string,
  fd: FormData
): Promise<CouponResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();
  const p = parse(fd);
  if ("error" in p) return { error: p.error };

  const { error } = await supabase.from("coupons").update(p.values).eq("id", id);
  if (error) {
    if (error.code === "23505") return { error: "This code already exists." };
    return { error: "Could not save: " + error.message };
  }

  revalidatePath("/admin/coupons");
  return { ok: true };
}

export async function deleteCoupon(id: string): Promise<CouponResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();

  const { data } = await supabase
    .from("coupons")
    .select("used_count")
    .eq("id", id)
    .single();

  if (data && Number(data.used_count) > 0) {
    return {
      error: "This coupon has already been used. Deactivate it instead of deleting.",
    };
  }

  const { error } = await supabase.from("coupons").delete().eq("id", id);
  if (error) return { error: "Could not delete: " + error.message };

  revalidatePath("/admin/coupons");
  return { ok: true };
}