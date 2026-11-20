"use server";

import { requireAdmin } from "@/lib/admin";

export type PaymentResult = { error?: string; ok?: boolean };

function readMethod(fd: FormData, prefix: "bkash" | "nagad") {
  const enabled = fd.get(`${prefix}_enabled`) === "on";
  const number = String(fd.get(`${prefix}_number`) ?? "").replace(/[\s-]/g, "");
  const instructions = String(fd.get(`${prefix}_instructions`) ?? "").trim();
  return { enabled, number, instructions };
}

export async function savePaymentSettings(
  fd: FormData
): Promise<PaymentResult> {
  const { supabase } = await requireAdmin();

  const bkash = readMethod(fd, "bkash");
  const nagad = readMethod(fd, "nagad");
  const cod = { enabled: fd.get("cod_enabled") === "on" };

  for (const [label, m] of [["bKash", bkash], ["Nagad", nagad]] as const) {
    if (m.instructions.length > 500) {
      return { error: `${label} instructions must be 500 characters or fewer.` };
    }
    if (m.enabled && !/^01[3-9]\d{8}$/.test(m.number)) {
      return { error: `${label} needs a valid number to be enabled (01XXXXXXXXX).` };
    }
  }

  if (!bkash.enabled && !nagad.enabled && !cod.enabled) {
    return { error: "Keep at least one payment method enabled." };
  }

  const { error } = await supabase.from("site_settings").upsert(
    {
      key: "payment",
      value: { bkash, nagad, cod },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (error) return { error: "Could not save: " + error.message };
  return { ok: true };
}