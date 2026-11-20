"use server";

import { requireAdmin } from "@/lib/admin";

export type ZoneResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateZone(
  id: string,
  charge: number,
  active: boolean
): Promise<ZoneResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  if (!Number.isFinite(charge) || charge < 0 || charge > 100000) {
    return { error: "Please enter a valid charge." };
  }
  const { supabase } = await requireAdmin();

  const { error } = await supabase
    .from("delivery_zones")
    .update({ charge, is_active: active })
    .eq("id", id);

  if (error) return { error: "Could not save: " + error.message };
  return { ok: true };
}