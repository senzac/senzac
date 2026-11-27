import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import BannersManager, { type BannerItem } from "./BannersManager";

export default async function BannersPage() {
  await connection();

  const supabase = await createClient();

  const [banners, collections, products] = await Promise.all([
    supabase
      .from("banners")
      .select("id, image_url, mobile_image_url, link_type, link_id, is_active")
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
      <p className="mb-6 max-w-2xl text-sm text-muted">
        The slider at the top of the homepage. Upload a <strong>Desktop</strong>{" "}
        banner (1920 x 840 px) and, for the best result, a separate{" "}
        <strong>Mobile</strong> banner (1080 x 1350 px). Put any text inside the
        image itself. Use &uarr; &darr; to change the order. Images are
        compressed automatically when you upload.
      </p>
      <BannersManager
        banners={(banners.data ?? []) as BannerItem[]}
        collections={collections.data ?? []}
        products={products.data ?? []}
      />
    </div>
  );
}