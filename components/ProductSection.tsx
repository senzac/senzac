import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import ProductCard, { type CardProduct } from "./ProductCard";
import SectionHeading from "@/components/SectionHeading";
import Reveal from "@/components/Reveal";

type Props = {
  title: string;
  eyebrow?: string;
  href?: string;
  mode: "new" | "featured";
};

export default async function ProductSection({
  title,
  eyebrow,
  href,
  mode,
}: Props) {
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
    <section className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-16">
      <SectionHeading eyebrow={eyebrow} title={title} href={href} />

      {products.length === 0 ? (
        <p className="text-sm text-muted">Products coming soon.</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-12 lg:grid-cols-4">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 80}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}