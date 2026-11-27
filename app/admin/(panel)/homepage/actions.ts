"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { HOME_SECTIONS } from "@/lib/homepage";

export type HomepageResult = { error?: string; ok?: boolean };

const IDS: string[] = HOME_SECTIONS.map((s) => s.id);

export async function saveHomepage(
  order: string[],
  hidden: string[]
): Promise<HomepageResult> {
  if (
    !Array.isArray(order) ||
    !Array.isArray(hidden) ||
    !order.every((id) => IDS.includes(id)) ||
    !hidden.every((id) => IDS.includes(id)) ||
    new Set(order).size !== order.length
  ) {
    return { error: "Invalid section list." };
  }

  const { supabase } = await requireAdmin();

  const { error } = await supabase.from("site_settings").upsert(
    {
      key: "homepage",
      value: { order, hidden: Array.from(new Set(hidden)) },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (error) return { error: "Could not save: " + error.message };

  revalidatePath("/");
  return { ok: true };
}