import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProductView from "@/components/ProductView";
import NotifyMe from "@/components/NotifyMe";
import ProductCard, { type CardProduct } from "@/components/ProductCard";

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

  const { data: related } = await supabase
    .from("products")
    .select(
      "id, name, slug, price, discount_price, front_image_url, back_image_url"
    )
    .eq("is_active", true)
    .eq("is_archived", false)
    .neq("id", product.id)
    .order("created_at", { ascending: false })
    .limit(4);

  const relatedProducts = (related ?? []) as CardProduct[];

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
        <section className="mx-auto max-w-7xl px-4 pb-12 md:px-8">
          <h2 className="mb-8 text-center font-brand text-3xl font-semibold uppercase tracking-[0.15em]">
            Related Products
          </h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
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
    <Suspense fallback={<div className="h-96" />}>
      <ProductContent params={params} />
    </Suspense>
  );
}