import { createClient } from "@/lib/supabase/server";
import { parseSiteSettings, type SiteSettings } from "@/lib/site-settings";

export async function getSiteSettings(): Promise<SiteSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "site")
    .maybeSingle();
  return parseSiteSettings(data?.value);
}