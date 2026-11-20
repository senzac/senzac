"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { cleanChart, type SizeChart } from "@/lib/size-chart";

export type SizeChartResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateSizeChart(
  productId: string,
  chart: SizeChart | null
): Promise<SizeChartResult> {
  if (!UUID.test(productId)) return { error: "Invalid product ID." };
  const { supabase } = await requireAdmin();

  let clean: SizeChart | null = null;

  if (chart && chart.rows.length > 0) {
    const res = cleanChart(chart);
    if (res.error || !res.chart) return { error: res.error ?? "Invalid chart." };
    clean = res.chart;
  }

  const { error } = await supabase
    .from("products")
    .update({ size_chart: clean, updated_at: new Date().toISOString() })
    .eq("id", productId);

  if (error) return { error: "Could not save: " + error.message };

  revalidatePath(`/admin/products/${productId}`);
  return { ok: true };
}