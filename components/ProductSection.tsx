import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import ProductCard, { type CardProduct } from "./ProductCard";

type Props = {
  title: string;
  mode: "new" | "featured";
};

export default async function ProductSection({ title, mode }: Props) {
  await connection();

  const supabase = await createClient();

  let query = supabase
    .from("products")
    .select(
      "id, name, slug, price, discount_price, front_image_url, back_image_url"
    )
    .eq("is_active", true)
    .eq("is_archived", false);

  if (mode === "featured") {
    query = query.eq("is_featured", true);
  }

  const { data } = await query
    .order("created_at", { ascending: false })
    .limit(8);

  const products = (data ?? []) as CardProduct[];

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 md:px-8">
      <h2 className="mb-8 text-center font-brand text-3xl font-semibold uppercase tracking-[0.15em]">
        {title}
      </h2>

      {products.length === 0 ? (
        <p className="text-center text-sm text-muted">Products coming soon.</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}