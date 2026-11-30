import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import ProductView from "@/components/ProductView";
import NotifyMe from "@/components/NotifyMe";
import ShareButton from "@/components/ShareButton";
import ProductReviews, { type ReviewItem } from "@/components/ProductReviews";
import ProductCard, { type CardProduct } from "@/components/ProductCard";
import SectionHeading from "@/components/SectionHeading";

const CARD_FIELDS =
  "id, name, slug, price, discount_price, front_image_url, back_image_url";

const taka = (n: number) => "\u09F3" + Number(n).toLocaleString("en-US");

// Link share korle jei preview (chhobi, naam, price) dekhay, tar data
async function getProductMeta(slug: string) {
  "use cache";
  cacheLife("minutes");

  if (!/^[a-z0-9-]+$/.test(slug)) return null;

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("products")
    .select(
      "name, description, price, discount_price, front_image_url, back_image_url"
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .eq("is_archived", false)
    .maybeSingle();

  if (!data) return null;

  return {
    name: data.name as string,
    description: (data.description as string | null) ?? "",
    price: Number(data.price),
    discount:
      data.discount_price !== null ? Number(data.discount_price) : null,
    image:
      (data.front_image_url as string | null) ??
      (data.back_image_url as string | null),
  };
}

export async function generateStaticParams() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("products")
    .select("slug")
    .eq("is_active", true)
    .eq("is_archived", false)
    .limit(100);

  const slugs = (data ?? []).map((r) => ({ slug: r.slug as string }));
  return slugs.length > 0 ? slugs : [{ slug: "sample-product" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductMeta(slug);
  if (!p) return { title: "Product not found" };

  const hasDiscount = p.discount !== null && p.discount < p.price;
  const now = hasDiscount ? (p.discount as number) : p.price;
  const priceLine = hasDiscount
    ? `${taka(now)} (was ${taka(p.price)})`
    : taka(now);

  const blurb = p.description.replace(/\s+/g, " ").trim().slice(0, 140);
  const description = blurb ? `${priceLine} - ${blurb}` : priceLine;
  const title = `${p.name} - ${priceLine}`;

  return {
    title: p.name,
    description,
    alternates: { canonical: `/products/${slug}` },
    openGraph: {
      title,
      description: "SENZAC - Premium streetwear from Bangladesh",
      url: `/products/${slug}`,
      siteName: "SENZAC",
      type: "website",
      images: p.image ? [{ url: p.image, alt: p.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: "SENZAC - Premium streetwear from Bangladesh",
      images: p.image ? [p.image] : undefined,
    },
  };
}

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

  // Approve kora review
  const { data: reviewRows } = await supabase
    .from("reviews")
    .select("id, name, rating, comment, is_verified, created_at")
    .eq("product_id", product.id)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(200);

  const reviews = (reviewRows ?? []) as ReviewItem[];
  const reviewCount = reviews.length;
  const average = reviewCount
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviewCount
    : 0;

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

  const hasDiscount =
    product.discount_price !== null &&
    Number(product.discount_price) < Number(product.price);
  const nowPrice = hasDiscount
    ? Number(product.discount_price)
    : Number(product.price);

  // Google-er jonno structured data (price, rating)
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const anyStock = (variants ?? []).some((v) => Number(v.stock) > 0);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      (product.description ?? "").replace(/\s+/g, " ").trim().slice(0, 500) ||
      product.name,
    image: [product.front_image_url, product.back_image_url].filter(Boolean),
    brand: { "@type": "Brand", name: "SENZAC" },
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: nowPrice,
      availability: anyStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${base}/products/${slug}`,
    },
    ...(reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: average.toFixed(1),
            reviewCount,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(ld).replace(/</g, "\\u003c"),
        }}
      />

      {/* Share button (breadcrumb-er dan dike) */}
      <div className="relative mx-auto h-0 max-w-7xl px-4 md:px-8">
        <div className="absolute right-4 top-3 z-20 md:right-8 md:top-6">
          <ShareButton
            title={product.name}
            text={`${product.name} - ${taka(nowPrice)}`}
            path={`/products/${slug}`}
          />
        </div>
      </div>

      <ProductView
        product={product}
        variants={variants ?? []}
        bundles={bundles ?? []}
        rating={{ average, count: reviewCount }}
      />

      {soldOut.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-10 md:px-8">
          <NotifyMe variants={soldOut} />
        </section>
      )}

      <ProductReviews productId={product.id} reviews={reviews} />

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
    <Suspense
      fallback={<div className="skeleton mx-auto my-10 h-[70vh] max-w-7xl" />}
    >
      <ProductContent params={params} />
    </Suspense>
  );
}