"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type ProductCollectionsResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setProductCollections(
  productId: string,
  collectionIds: string[]
): Promise<ProductCollectionsResult> {
  if (!UUID.test(productId)) return { error: "Invalid product ID." };
  if (!Array.isArray(collectionIds) || !collectionIds.every((c) => UUID.test(c))) {
    return { error: "Collection Invalid ID." };
  }
  const { supabase } = await requireAdmin();

  const { data: existing, error: readError } = await supabase
    .from("product_collections")
    .select("collection_id")
    .eq("product_id", productId);
  if (readError) return { error: "Porte parini: " + readError.message };

  const current = new Set((existing ?? []).map((r) => r.collection_id as string));
  const wanted = new Set(collectionIds);

  const toRemove = [...current].filter((id) => !wanted.has(id));
  const toAdd = [...wanted].filter((id) => !current.has(id));

  if (toRemove.length > 0) {
    const { error } = await supabase
      .from("product_collections")
      .delete()
      .eq("product_id", productId)
      .in("collection_id", toRemove);
    if (error) return { error: "Could not save: " + error.message };
  }

  if (toAdd.length > 0) {
    const { error } = await supabase
      .from("product_collections")
      .insert(toAdd.map((collection_id) => ({ product_id: productId, collection_id })));
    if (error) return { error: "Could not save: " + error.message };
  }

  revalidatePath("/");
  revalidatePath(`/admin/products/${productId}`);
  return { ok: true };
}