import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import BundlesManager from "./BundlesManager";

export default async function BundlesPage() {
  await connection();

  const supabase = await createClient();

  const { data: bundles } = await supabase
    .from("bundle_offers")
    .select("id, name, quantity, total_price, product_id, is_active")
    .order("quantity", { ascending: true });

  const { data: products } = await supabase
    .from("products")
    .select("id, name")
    .eq("is_archived", false)
    .order("name", { ascending: true });

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Bundle offers</h1>
      <p className="mb-6 text-sm text-muted">
        For example: 2 for Tk 800, 3 for Tk 1100. An &quot;All products&quot;
        offer applies to every T-shirt in the cart. If a product has its own offer,
        only that offer applies to that product.
      </p>
      <BundlesManager
        bundles={(bundles ?? []).map((b) => ({
          ...b,
          total_price: Number(b.total_price),
        }))}
        products={products ?? []}
      />
    </div>
  );
}