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
        Jemon 2-ta nile Tk 800, 3-ta nile Tk 1100. &quot;Shob product&quot;
        offer cart-er shob T-shirt-e kaj kore. Kono product-er nijer offer
        thakle oi product-e shudhu seta-i kaj kore.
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