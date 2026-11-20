"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type ColorImageResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function imageOk(url: string) {
  if (!url) return true;
  return url.startsWith(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/`
  );
}

export async function setColorImages(
  productId: string,
  color: string,
  frontUrl: string,
  backUrl: string
): Promise<ColorImageResult> {
  if (!UUID.test(productId)) return { error: "Invalid product ID." };
  const c = String(color ?? "").trim();
  if (!c || c.length > 40) return { error: "Invalid color." };
  if (!imageOk(frontUrl) || !imageOk(backUrl)) {
    return { error: "Invalid image URL." };
  }

  const update: Record<string, string> = {};
  if (frontUrl) update.front_image_url = frontUrl;
  if (backUrl) update.back_image_url = backUrl;
  if (Object.keys(update).length === 0) {
    return { error: "Please add at least one image." };
  }

  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from("product_variants")
    .update(update)
    .eq("product_id", productId)
    .eq("color", c);

  if (error) return { error: "Could not save: " + error.message };

  revalidatePath(`/admin/products/${productId}`);
  return { ok: true };
}

export async function clearColorImages(
  productId: string,
  color: string
): Promise<ColorImageResult> {
  if (!UUID.test(productId)) return { error: "Invalid product ID." };
  const c = String(color ?? "").trim();
  if (!c || c.length > 40) return { error: "Invalid color." };

  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from("product_variants")
    .update({ front_image_url: null, back_image_url: null })
    .eq("product_id", productId)
    .eq("color", c);

  if (error) return { error: "Could not save: " + error.message };

  revalidatePath(`/admin/products/${productId}`);
  return { ok: true };
}