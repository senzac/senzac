import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import CouponsManager from "./CouponsManager";

export default async function CouponsPage() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("coupons")
    .select(
      "id, code, discount_type, discount_value, min_order_amount, expires_at, usage_limit, per_customer_limit, used_count, is_active"
    )
    .order("created_at", { ascending: false });

  const now = Date.now();

  const coupons = (data ?? []).map((c) => ({
    id: c.id as string,
    code: c.code as string,
    discount_type: c.discount_type as "percentage" | "fixed",
    discount_value: Number(c.discount_value),
    min_order_amount: Number(c.min_order_amount),
    expires_at: c.expires_at as string | null,
    expired: c.expires_at ? new Date(c.expires_at as string).getTime() < now : false,
    usage_limit: c.usage_limit as number | null,
    per_customer_limit: c.per_customer_limit as number | null,
    used_count: Number(c.used_count),
    is_active: c.is_active as boolean,
  }));

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Coupons</h1>
      <CouponsManager coupons={coupons} />
    </div>
  );
}