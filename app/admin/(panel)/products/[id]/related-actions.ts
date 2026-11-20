"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type RelatedResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setRelatedProducts(
  productId: string,
  ids: string[]
): Promise<RelatedResult> {
  if (!UUID.test(productId)) return { error: "Invalid product ID." };
  if (!Array.isArray(ids) || ids.length > 12) {
    return { error: "You can select up to 12 related products." };
  }
  const unique = Array.from(new Set(ids));
  if (!unique.every((id) => UUID.test(id) && id !== productId)) {
    return { error: "Invalid related product." };
  }

  const { supabase } = await requireAdmin();

  const del = unique.length
    ? supabase
        .from("related_products")
        .delete()
        .eq("product_id", productId)
        .not("related_id", "in", `(${unique.join(",")})`)
    : supabase.from("related_products").delete().eq("product_id", productId);

  const { error: delError } = await del;
  if (delError) return { error: "Could not save: " + delError.message };

  if (unique.length > 0) {
    const { error } = await supabase.from("related_products").upsert(
      unique.map((related_id, i) => ({
        product_id: productId,
        related_id,
        sort_order: i,
      })),
      { onConflict: "product_id,related_id" }
    );
    if (error) return { error: "Could not save: " + error.message };
  }

  revalidatePath(`/admin/products/${productId}`);
  return { ok: true };
}