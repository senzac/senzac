import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { parseMarketing, type Marketing } from "@/lib/marketing-types";

export async function getMarketing(): Promise<Marketing> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "marketing")
    .maybeSingle();

  return parseMarketing(data?.value);
}