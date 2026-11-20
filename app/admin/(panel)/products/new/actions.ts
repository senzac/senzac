"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type ProductResult = { error?: string; ok?: boolean };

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

export async function createProduct(
  formData: FormData
): Promise<ProductResult> {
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

  if (!name) return { error: "Please enter the product name." };
  if (!slug) return { error: "Could not create a slug. Please enter a name or slug in English." };
  if (price === null || Number.isNaN(price) || price < 0) {
    return { error: "Please enter a valid price." };
  }
  if (
    discount !== null &&
    (Number.isNaN(discount) || discount < 0 || discount >= price)
  ) {
    return { error: "Discount price must be lower than the regular price." };
  }

  // Shudhu amader nijer storage-er image allow
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/`;
  for (const url of [front, back]) {
    if (url && !url.startsWith(base)) {
      return { error: "Invalid image URL." };
    }
  }

  const { error } = await supabase.from("products").insert({
    name,
    slug,
    price,
    discount_price: discount,
    description: description || null,
    category: category || null,
    keywords: keywords || null,
    front_image_url: front || null,
    back_image_url: back || null,
    is_featured: formData.get("is_featured") === "on",
    is_active: formData.get("is_active") === "on",
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "This slug is already in use. Please choose another." };
    }
    return { error: "Could not save the product: " + error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
  return { ok: true };
}