"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { cleanChart, type SizeChart } from "@/lib/size-chart";

export type TemplateResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveTemplate(
  id: string | null,
  name: string,
  chart: SizeChart
): Promise<TemplateResult> {
  const { supabase } = await requireAdmin();

  const cleanName = String(name ?? "").trim();
  if (!cleanName) return { error: "Please enter a template name." };
  if (cleanName.length > 60) return { error: "Name must be 60 characters or fewer." };
  if (!chart || !Array.isArray(chart.rows) || chart.rows.length === 0) {
    return { error: "Please add at least one size row." };
  }

  const res = cleanChart(chart);
  if (res.error || !res.chart) return { error: res.error ?? "Invalid chart." };

  const query = id
    ? UUID.test(id)
      ? supabase
          .from("size_chart_templates")
          .update({ name: cleanName, chart: res.chart })
          .eq("id", id)
      : null
    : supabase
        .from("size_chart_templates")
        .insert({ name: cleanName, chart: res.chart });

  if (!query) return { error: "Invalid template ID." };

  const { error } = await query;
  if (error) {
    if (error.code === "23505") {
      return { error: "A template with this name already exists." };
    }
    return { error: "Could not save: " + error.message };
  }

  revalidatePath("/admin/size-charts");
  return { ok: true };
}

export async function deleteTemplate(id: string): Promise<TemplateResult> {
  if (!UUID.test(id)) return { error: "Invalid template ID." };
  const { supabase } = await requireAdmin();

  const { error } = await supabase
    .from("size_chart_templates")
    .delete()
    .eq("id", id);

  if (error) return { error: "Could not delete: " + error.message };

  revalidatePath("/admin/size-charts");
  return { ok: true };
}