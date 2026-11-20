import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import BannersManager, { type BannerItem } from "./BannersManager";

export default async function BannersPage() {
  await connection();

  const supabase = await createClient();

  const [banners, collections, products] = await Promise.all([
    supabase
      .from("banners")
      .select("id, image_url, link_type, link_id, is_active")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase.from("collections").select("id, name").order("sort_order"),
    supabase
      .from("products")
      .select("id, name")
      .eq("is_archived", false)
      .order("name"),
  ]);

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Banners</h1>
      <p className="mb-6 text-sm text-muted">
        The slider at the top of the homepage. No text is shown over banners.
        Use &uarr; &darr; to change the order.
      </p>
      <BannersManager
        banners={(banners.data ?? []) as BannerItem[]}
        collections={collections.data ?? []}
        products={products.data ?? []}
      />
    </div>
  );
}