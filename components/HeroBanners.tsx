import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import HeroSlider, { type Slide } from "./HeroSlider";

export default async function HeroBanners() {
  await connection();

  const supabase = await createClient();

  const { data: banners } = await supabase
    .from("banners")
    .select("id, image_url, link_type, link_id")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (!banners || banners.length === 0) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center bg-line text-sm text-muted md:aspect-[16/7]">
        No banners yet. Add banners from the Admin Dashboard.
      </div>
    );
  }

  const collectionIds = banners
    .filter((b) => b.link_type === "collection" && b.link_id)
    .map((b) => b.link_id as string);
  const productIds = banners
    .filter((b) => b.link_type === "product" && b.link_id)
    .map((b) => b.link_id as string);

  const collections = collectionIds.length
    ? (
        await supabase
          .from("collections")
          .select("id, slug")
          .in("id", collectionIds)
      ).data ?? []
    : [];

  const products = productIds.length
    ? (
        await supabase
          .from("products")
          .select("id, slug")
          .in("id", productIds)
      ).data ?? []
    : [];

  const slides: Slide[] = banners.map((b) => {
    let href: string | null = null;
    if (b.link_type === "collection") {
      const c = collections.find((x) => x.id === b.link_id);
      if (c) href = `/collections/${c.slug}`;
    }
    if (b.link_type === "product") {
      const p = products.find((x) => x.id === b.link_id);
      if (p) href = `/products/${p.slug}`;
    }
    return { id: b.id, imageUrl: b.image_url, href };
  });

  return <HeroSlider slides={slides} />;
}