import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, siteUrl } from "@/lib/email";
import { backInStockEmail } from "@/lib/email-templates";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Stock ferot ashle, "Notify me" dewa customer-der email pathano
export async function notifyBackInStock(variantIds: string[]) {
  const ids = Array.from(new Set(variantIds.filter((v) => UUID.test(v))));
  if (ids.length === 0) return;

  const admin = createAdminClient();

  const { data: variants } = await admin
    .from("product_variants")
    .select("id, size, color, product_id")
    .in("id", ids)
    .gt("stock", 0)
    .eq("is_active", true);

  if (!variants || variants.length === 0) return;

  const productIds = Array.from(new Set(variants.map((v) => v.product_id as string)));
  const { data: products } = await admin
    .from("products")
    .select("id, name, slug")
    .in("id", productIds)
    .eq("is_active", true)
    .eq("is_archived", false);

  const productMap = new Map((products ?? []).map((p) => [p.id as string, p]));
  const base = siteUrl();

  for (const v of variants) {
    const p = productMap.get(v.product_id as string);
    if (!p) continue;

    const { data: subs } = await admin
      .from("stock_notifications")
      .select("id, email")
      .eq("variant_id", v.id)
      .is("notified_at", null)
      .limit(200);

    for (const s of subs ?? []) {
      const c = backInStockEmail(
        p.name as string,
        `${v.color} / ${v.size}`,
        p.slug as string,
        base
      );
      const ok = await sendEmail({
        to: s.email as string,
        subject: c.subject,
        html: c.html,
      });
      if (ok) {
        await admin
          .from("stock_notifications")
          .update({ notified_at: new Date().toISOString() })
          .eq("id", s.id);
      }
    }
  }
}

// Order cancel/reject hole stock ferot ashe, tai oi order-er variant-er notify
export async function notifyRestockForOrder(orderId: string) {
  if (!UUID.test(orderId)) return;
  const admin = createAdminClient();
  const { data } = await admin
    .from("order_items")
    .select("variant_id")
    .eq("order_id", orderId);

  const ids = (data ?? [])
    .map((r) => r.variant_id as string | null)
    .filter((v): v is string => !!v);

  await notifyBackInStock(ids);
}