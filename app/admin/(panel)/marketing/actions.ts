"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { MARKETING_RX, type Marketing } from "@/lib/marketing-types";

export type MarketingResult = { error?: string; ok?: boolean };

const LABELS: Record<keyof Marketing, string> = {
  metaPixel: "Facebook Pixel ID",
  ga4: "Google Analytics ID",
  adsId: "Google Ads ID",
  adsLabel: "Conversion label",
  gtm: "Google Tag Manager ID",
};

export async function saveMarketing(fd: FormData): Promise<MarketingResult> {
  const { supabase } = await requireAdmin();

  const value: Marketing = {
    metaPixel: "",
    ga4: "",
    adsId: "",
    adsLabel: "",
    gtm: "",
  };

  for (const key of Object.keys(value) as (keyof Marketing)[]) {
    const v = String(fd.get(key) ?? "").trim();
    if (v && !MARKETING_RX[key].test(v)) {
      return { error: `${LABELS[key]} thik format-e nei.` };
    }
    value[key] = v;
  }

  if (value.adsLabel && !value.adsId) {
    return { error: "Conversion label dite hole Google Ads ID-o dao." };
  }

  const { error } = await supabase.from("site_settings").upsert(
    { key: "marketing", value, updated_at: new Date().toISOString() },
    { onConflict: "key" }
  );

  if (error) return { error: "Could not save: " + error.message };

  revalidatePath("/admin/marketing");
  return { ok: true };
}