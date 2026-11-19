"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type SettingsResult = { error?: string; ok?: boolean };

function text(fd: FormData, key: string, max: number) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

function url(fd: FormData, key: string, label: string): string | { error: string } {
  const v = text(fd, key, 200);
  if (!v) return "";
  if (!/^https?:\/\/[^\s]+$/.test(v)) {
    return { error: `${label} link http:// ba https:// diye shuru hote hobe.` };
  }
  return v;
}

export async function saveSiteSettings(fd: FormData): Promise<SettingsResult> {
  const { supabase } = await requireAdmin();

  const email = text(fd, "contact_email", 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Contact email thik na." };
  }

  const social: Record<string, string> = {};
  for (const [key, label] of [
    ["instagram", "Instagram"],
    ["facebook", "Facebook"],
    ["tiktok", "TikTok"],
    ["youtube", "YouTube"],
  ] as const) {
    const u = url(fd, `social_${key}`, label);
    if (typeof u !== "string") return { error: u.error };
    social[key] = u;
  }

  const value = {
    contact: {
      phone: text(fd, "contact_phone", 40),
      email,
      address: text(fd, "contact_address", 300),
      hours: text(fd, "contact_hours", 120),
    },
    social,
    brand: {
      title: text(fd, "brand_title", 80) || "The SENZAC Story",
      text: text(fd, "brand_text", 1500),
    },
    pages: {
      about: text(fd, "page_about", 20000),
      shipping: text(fd, "page_shipping", 20000),
      returns: text(fd, "page_returns", 20000),
      privacy: text(fd, "page_privacy", 20000),
      terms: text(fd, "page_terms", 20000),
    },
  };

  const { error } = await supabase.from("site_settings").upsert(
    { key: "site", value, updated_at: new Date().toISOString() },
    { onConflict: "key" }
  );

  if (error) return { error: "Save hoy ni: " + error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}