"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireStaff } from "@/lib/admin";
import { notifyBackInStock } from "@/lib/stock-notify";

export type VariantResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function addVariant(
  productId: string,
  formData: FormData
): Promise<VariantResult> {
  if (!UUID.test(productId)) return { error: "Invalid product ID." };
  const { supabase } = await requireAdmin();

  const size = String(formData.get("size") ?? "").trim().toUpperCase();
  const color = String(formData.get("color") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim().toUpperCase();
  const stock = Number(formData.get("stock") ?? 0);

  if (!size) return { error: "Enter a size (for example M)." };
  if (!color) return { error: "Enter a color (for example Black)." };
  if (!sku) return { error: "Enter a SKU (for example TEE-M-BLK)." };
  if (!Number.isInteger(stock) || stock < 0) {
    return { error: "Stock must be 0 or a whole number above 0." };
  }

  const { error } = await supabase.from("product_variants").insert({
    product_id: productId,
    size,
    color,
    sku,
    stock,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "This SKU or this size + color already exists." };
    }
    return { error: "Could not save: " + error.message };
  }

  revalidatePath(`/admin/products/${productId}`);
  return { ok: true };
}

// Admin ar Staff duijon-i stock bodlate pare
export async function updateVariant(
  variantId: string,
  productId: string,
  stock: number,
  isActive: boolean
): Promise<VariantResult> {
  if (!UUID.test(variantId) || !UUID.test(productId)) {
    return { error: "Invalid ID." };
  }
  if (!Number.isInteger(stock) || stock < 0) {
    return { error: "Stock must be 0 or a whole number above 0." };
  }
  const { supabase } = await requireStaff();

  const { error } = await supabase
    .from("product_variants")
    .update({ stock, is_active: isActive })
    .eq("id", variantId)
    .eq("product_id", productId);

  if (error) return { error: "Could not save: " + error.message };

  // Stock thakle, "Notify me" dewa customer-der email jabe
  if (stock > 0 && isActive) {
    after(async () => {
      await notifyBackInStock([variantId]);
    });
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/inventory");
  return { ok: true };
}

export async function deleteVariant(
  variantId: string,
  productId: string
): Promise<VariantResult> {
  if (!UUID.test(variantId) || !UUID.test(productId)) {
    return { error: "Invalid ID." };
  }
  const { supabase } = await requireAdmin();

  const { error } = await supabase
    .from("product_variants")
    .delete()
    .eq("id", variantId)
    .eq("product_id", productId);

  if (error) return { error: "Could not delete: " + error.message };

  revalidatePath(`/admin/products/${productId}`);
  return { ok: true };
}