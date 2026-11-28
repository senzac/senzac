import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import HeroSlider, { type Slide } from "./HeroSlider";

function FallbackHero() {
  return (
    <section className="flex aspect-[4/3] w-full items-center justify-center bg-foreground text-background md:aspect-auto md:h-[calc(100svh-7rem)] md:max-h-[860px] md:min-h-[440px]">
      <div className="px-4 text-center">
        <p className="mb-3 text-[11px] uppercase tracking-[0.35em] opacity-70">
          Premium Streetwear
        </p>
        <h1 className="font-brand text-6xl font-semibold uppercase tracking-[0.16em] md:text-9xl">
          SENZAC
        </h1>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/shop"
            className="bg-background px-8 py-3 text-xs uppercase tracking-[0.2em] text-foreground transition-opacity hover:opacity-80"
          >
            Shop all
          </Link>
          <Link
            href="/collections"
            className="border border-background px-8 py-3 text-xs uppercase tracking-[0.2em] transition-colors hover:bg-background hover:text-foreground"
          >
            Collections
          </Link>
        </div>
      </div>
    </section>
  );
}

export default async function HeroBanners() {
  await connection();

  const supabase = await createClient();

  const { data: banners } = await supabase
    .from("banners")
    .select("id, image_url, mobile_image_url, link_type, link_id")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (!banners || banners.length === 0) return <FallbackHero />;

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
    return {
      id: b.id,
      imageUrl: b.image_url,
      mobileUrl: (b.mobile_image_url as string | null) ?? null,
      href,
    };
  });

  return <HeroSlider slides={slides} />;
}