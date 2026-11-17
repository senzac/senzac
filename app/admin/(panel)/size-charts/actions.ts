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
  if (!cleanName) return { error: "Template-er naam dao." };
  if (cleanName.length > 60) return { error: "Naam 60 akkhor-er moddhe dao." };
  if (!chart || !Array.isArray(chart.rows) || chart.rows.length === 0) {
    return { error: "Kom-pokkhe ekta size row dao." };
  }

  const res = cleanChart(chart);
  if (res.error || !res.chart) return { error: res.error ?? "Chart thik na." };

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

  if (!query) return { error: "Template ID thik na." };

  const { error } = await query;
  if (error) {
    if (error.code === "23505") {
      return { error: "Ei naam-e template already ache." };
    }
    return { error: "Save hoy ni: " + error.message };
  }

  revalidatePath("/admin/size-charts");
  return { ok: true };
}

export async function deleteTemplate(id: string): Promise<TemplateResult> {
  if (!UUID.test(id)) return { error: "Template ID thik na." };
  const { supabase } = await requireAdmin();

  const { error } = await supabase
    .from("size_chart_templates")
    .delete()
    .eq("id", id);

  if (error) return { error: "Delete hoy ni: " + error.message };

  revalidatePath("/admin/size-charts");
  return { ok: true };
}