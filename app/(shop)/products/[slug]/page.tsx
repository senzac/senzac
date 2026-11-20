import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProductView from "@/components/ProductView";
import NotifyMe from "@/components/NotifyMe";
import ProductCard, { type CardProduct } from "@/components/ProductCard";
import SectionHeading from "@/components/SectionHeading";

const CARD_FIELDS =
  "id, name, slug, price, discount_price, front_image_url, back_image_url";

async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();

  const { slug } = await params;
  if (!/^[a-z0-9-]+$/.test(slug)) notFound();

  const supabase = await createClient();

  const { data: product } = await supabase
    .from("products")
    .select(
      "id, name, description, price, discount_price, front_image_url, back_image_url, size_chart"
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .eq("is_archived", false)
    .single();

  if (!product) notFound();

  const { data: variants } = await supabase
    .from("product_variants")
    .select("id, sku, size, color, stock, front_image_url, back_image_url")
    .eq("product_id", product.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  const { data: bundles } = await supabase
    .from("bundle_offers")
    .select("id, name, quantity, total_price")
    .eq("is_active", true)
    .or(`product_id.eq.${product.id},product_id.is.null`)
    .order("quantity", { ascending: true });

  // Admin-er choose kora related product
  let relatedProducts: CardProduct[] = [];

  const { data: relRows } = await supabase
    .from("related_products")
    .select("related_id, sort_order")
    .eq("product_id", product.id)
    .order("sort_order", { ascending: true })
    .limit(8);

  if (relRows && relRows.length > 0) {
    const ids = relRows.map((r) => r.related_id as string);
    const { data } = await supabase
      .from("products")
      .select(CARD_FIELDS)
      .in("id", ids)
      .eq("is_active", true)
      .eq("is_archived", false);

    const map = new Map((data ?? []).map((p) => [p.id as string, p]));
    relatedProducts = ids
      .map((id) => map.get(id))
      .filter((p): p is NonNullable<typeof p> => !!p) as CardProduct[];
  }

  // Admin kichu na dile latest 4-ta
  if (relatedProducts.length === 0) {
    const { data: latest } = await supabase
      .from("products")
      .select(CARD_FIELDS)
      .eq("is_active", true)
      .eq("is_archived", false)
      .neq("id", product.id)
      .order("created_at", { ascending: false })
      .limit(4);
    relatedProducts = (latest ?? []) as CardProduct[];
  }

  const soldOut = (variants ?? [])
    .filter((v) => Number(v.stock) <= 0)
    .map((v) => ({
      id: v.id as string,
      label: `${v.color} / ${v.size}`,
    }));

  return (
    <>
      <ProductView
        product={product}
        variants={variants ?? []}
        bundles={bundles ?? []}
      />

      {soldOut.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-10 md:px-8">
          <NotifyMe variants={soldOut} />
        </section>
      )}

      {relatedProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-8">
          <SectionHeading eyebrow="Related" title="You may also like" />
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
            {relatedProducts.map((p) => (
              <div
                key={p.id}
                className="w-[46%] shrink-0 snap-start md:w-auto"
              >
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="skeleton mx-auto my-10 h-[70vh] max-w-7xl" />}>
      <ProductContent params={params} />
    </Suspense>
  );
}