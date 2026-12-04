"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireStaff } from "@/lib/admin";
import { syncActiveShipments, syncShipmentById } from "@/lib/couriers/sync";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function syncOneShipment(
  shipmentId: string
): Promise<{ ok?: boolean; error?: string }> {
  if (!UUID.test(shipmentId)) return { error: "Invalid ID." };
  await requireStaff();

  const res = await syncShipmentById(shipmentId);
  revalidatePath("/admin", "layout");
  if (res.error) return { error: res.error };
  return { ok: true };
}

export async function syncAllShipments(): Promise<{
  ok?: boolean;
  message: string;
}> {
  await requireStaff();

  const res = await syncActiveShipments({ limit: 50 });
  revalidatePath("/admin", "layout");

  if (res.checked === 0) {
    return { ok: true, message: "No active parcels to check." };
  }
  const base = `Checked ${res.checked} parcel(s), ${res.changed} changed.`;
  if (res.errors.length > 0) {
    return { message: `${base} Problems: ${res.errors.slice(0, 3).join(" | ")}` };
  }
  return { ok: true, message: base };
}

export async function saveCourierDefaults(
  fd: FormData
): Promise<{ ok?: boolean; error?: string }> {
  const { supabase } = await requireAdmin();

  const courier = String(fd.get("courier") ?? "");
  const weight = Number(fd.get("weight"));

  if (courier && courier !== "steadfast" && courier !== "pathao") {
    return { error: "Invalid courier." };
  }
  if (!(weight >= 0.1 && weight <= 10)) {
    return { error: "Weight must be between 0.1 and 10 kg." };
  }

  const { error } = await supabase.from("site_settings").upsert(
    {
      key: "courier",
      value: { courier, weight, markShipped: fd.get("markShipped") === "on" },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  if (error) return { error: "Could not save: " + error.message };

  revalidatePath("/admin", "layout");
  return { ok: true };
}