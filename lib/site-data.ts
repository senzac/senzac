import { createClient } from "@/lib/supabase/server";
import { parseSiteSettings, type SiteSettings } from "@/lib/site-settings";
import { parseHomepage, type HomeSectionState } from "@/lib/homepage";

export async function getSiteSettings(): Promise<SiteSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "site")
    .maybeSingle();
  return parseSiteSettings(data?.value);
}

export async function getHomepageLayout(): Promise<HomeSectionState[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "homepage")
    .maybeSingle();
  return parseHomepage(data?.value);
}