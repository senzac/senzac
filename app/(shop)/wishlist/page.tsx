import { Suspense } from "react";
import { connection } from "next/server";
import { requireUser } from "@/lib/customer";
import AccountNav from "@/components/AccountNav";
import WishlistGrid, { type WishItem } from "./WishlistGrid";

async function Content() {
  await connection();
  const { supabase, user } = await requireUser("/wishlist");

  const { data: rows } = await supabase
    .from("wishlists")
    .select("product_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);

  const ids = (rows ?? []).map((r) => r.product_id as string);

  let items: WishItem[] = [];

  if (ids.length > 0) {
    const { data: products } = await supabase
      .from("products")
      .select("id, name, slug, price, discount_price, front_image_url")
      .in("id", ids);

    const { data: variants } = await supabase
      .from("product_variants")
      .select("id, product_id, size, color, stock")
      .in("product_id", ids)
      .eq("is_active", true)
      .gt("stock", 0);

    const byId = new Map((products ?? []).map((p) => [p.id as string, p]));

    items = ids
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => !!p)
      .map((p) => ({
        id: p.id as string,
        name: p.name as string,
        slug: p.slug as string,
        price: Number(p.price),
        discount_price:
          p.discount_price !== null ? Number(p.discount_price) : null,
        image: (p.front_image_url as string | null) ?? null,
        variants: (variants ?? [])
          .filter((v) => v.product_id === p.id)
          .map((v) => ({
            id: v.id as string,
            label: `${v.color} / ${v.size}`,
          })),
      }));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
      <h1 className="mb-8 font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        My account
      </h1>
      <AccountNav active="wishlist" />
      <WishlistGrid items={items} />
    </div>
  );
}

export default function WishlistPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content />
    </Suspense>
  );
}