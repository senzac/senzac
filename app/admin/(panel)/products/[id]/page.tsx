import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import EditForm from "./EditForm";
import VariantsManager from "./VariantsManager";
import SizeChartEditor from "./SizeChartEditor";
import ProductCollections from "./ProductCollections";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select(
      "id, name, slug, price, discount_price, description, category, keywords, front_image_url, back_image_url, is_active, is_featured, size_chart"
    )
    .eq("id", id)
    .eq("is_archived", false)
    .single();

  if (!product) notFound();

  const { data: variants } = await supabase
    .from("product_variants")
    .select("id, sku, size, color, stock, is_active")
    .eq("product_id", id)
    .order("created_at", { ascending: true });

  const { data: allVariants } = await supabase
    .from("product_variants")
    .select("size, color");

  const knownSizes = Array.from(
    new Set((allVariants ?? []).map((v) => v.size as string))
  );
  const knownColors = Array.from(
    new Set((allVariants ?? []).map((v) => v.color as string))
  );

  const { data: templates } = await supabase
    .from("size_chart_templates")
    .select("id, name, chart")
    .order("name", { ascending: true });

  const { data: collections } = await supabase
    .from("collections")
    .select("id, name, is_active")
    .order("sort_order", { ascending: true });

  const { data: assigned } = await supabase
    .from("product_collections")
    .select("collection_id")
    .eq("product_id", id);

  return (
    <div>
      <Link
        href="/admin/products"
        className="mb-4 inline-block text-sm text-muted hover:text-foreground"
      >
        &larr; Back to products
      </Link>
      <h1 className="mb-6 text-2xl font-semibold">Edit product</h1>
      <EditForm product={product} />
      <ProductCollections
        productId={product.id}
        collections={collections ?? []}
        selectedIds={(assigned ?? []).map((a) => a.collection_id as string)}
      />
      <VariantsManager
        productId={product.id}
        variants={variants ?? []}
        knownSizes={knownSizes}
        knownColors={knownColors}
      />
      <SizeChartEditor
        productId={product.id}
        chart={product.size_chart}
        templates={templates ?? []}
      />
    </div>
  );
}