"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";

export type ProductResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function num(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim();
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

export async function updateProduct(
  id: string,
  formData: FormData
): Promise<ProductResult> {
  if (!UUID.test(id)) return { error: "Product ID thik na." };
  const { supabase } = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "").trim() || name);
  const price = num(formData.get("price"));
  const discount = num(formData.get("discount_price"));
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const keywords = String(formData.get("keywords") ?? "").trim();
  const front = String(formData.get("front_image_url") ?? "");
  const back = String(formData.get("back_image_url") ?? "");

  if (!name) return { error: "Product-er naam dao." };
  if (!slug) return { error: "Slug banano jachche na." };
  if (price === null || Number.isNaN(price) || price < 0) {
    return { error: "Price thik moto dao." };
  }
  if (
    discount !== null &&
    (Number.isNaN(discount) || discount < 0 || discount >= price)
  ) {
    return { error: "Discount price, normal price-er cheye kom hote hobe." };
  }

  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/`;
  for (const url of [front, back]) {
    if (url && !url.startsWith(base)) {
      return { error: "Image URL thik na." };
    }
  }

  const update: Record<string, unknown> = {
    name,
    slug,
    price,
    discount_price: discount,
    description: description || null,
    category: category || null,
    keywords: keywords || null,
    is_featured: formData.get("is_featured") === "on",
    is_active: formData.get("is_active") === "on",
    updated_at: new Date().toISOString(),
  };
  // Notun image dile tobei bodlabe
  if (front) update.front_image_url = front;
  if (back) update.back_image_url = back;

  const { error } = await supabase.from("products").update(update).eq("id", id);

  if (error) {
    if (error.code === "23505") {
      return { error: "Ei slug already ache. Onno slug dao." };
    }
    return { error: "Save hoy ni: " + error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
  return { ok: true };
}

export async function archiveProduct(id: string) {
  if (!UUID.test(id)) return;
  const { supabase } = await requireAdmin();

  await supabase
    .from("products")
    .update({ is_archived: true, is_active: false })
    .eq("id", id);

  revalidatePath("/");
  revalidatePath("/admin/products");
  redirect("/admin/products");
}