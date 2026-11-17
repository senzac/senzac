"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type BundleResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Parsed =
  | { error: string }
  | {
      values: {
        name: string;
        quantity: number;
        total_price: number;
        product_id: string | null;
        is_active: boolean;
      };
    };

function parse(fd: FormData): Parsed {
  const quantity = Number(fd.get("quantity"));
  const total = Number(fd.get("total_price"));
  const scope = String(fd.get("product_id") ?? "");
  const nameInput = String(fd.get("name") ?? "").trim();

  if (!Number.isInteger(quantity) || quantity < 2 || quantity > 20) {
    return { error: "Quantity 2 theke 20-er moddhe dao." };
  }
  if (!Number.isFinite(total) || total < 0) {
    return { error: "Total price thik moto dao." };
  }
  if (scope && !UUID.test(scope)) return { error: "Product thik na." };
  if (nameInput.length > 60) return { error: "Naam 60 akkhor-er moddhe dao." };

  return {
    values: {
      name: nameInput || `Buy ${quantity}`,
      quantity,
      total_price: total,
      product_id: scope || null,
      is_active: fd.get("is_active") === "on",
    },
  };
}

export async function createBundle(fd: FormData): Promise<BundleResult> {
  const { supabase } = await requireAdmin();
  const p = parse(fd);
  if ("error" in p) return { error: p.error };

  if (p.values.is_active) {
    let dup = supabase
      .from("bundle_offers")
      .select("id")
      .eq("quantity", p.values.quantity)
      .eq("is_active", true);
    dup = p.values.product_id
      ? dup.eq("product_id", p.values.product_id)
      : dup.is("product_id", null);
    const { data } = await dup.limit(1);
    if (data && data.length > 0) {
      return { error: "Ei quantity-r active offer already ache." };
    }
  }

  const { error } = await supabase.from("bundle_offers").insert(p.values);
  if (error) return { error: "Save hoy ni: " + error.message };

  revalidatePath("/admin/bundles");
  return { ok: true };
}

export async function updateBundle(
  id: string,
  fd: FormData
): Promise<BundleResult> {
  if (!UUID.test(id)) return { error: "ID thik na." };
  const { supabase } = await requireAdmin();
  const p = parse(fd);
  if ("error" in p) return { error: p.error };

  if (p.values.is_active) {
    let dup = supabase
      .from("bundle_offers")
      .select("id")
      .eq("quantity", p.values.quantity)
      .eq("is_active", true)
      .neq("id", id);
    dup = p.values.product_id
      ? dup.eq("product_id", p.values.product_id)
      : dup.is("product_id", null);
    const { data } = await dup.limit(1);
    if (data && data.length > 0) {
      return { error: "Ei quantity-r active offer already ache." };
    }
  }

  const { error } = await supabase
    .from("bundle_offers")
    .update(p.values)
    .eq("id", id);
  if (error) return { error: "Save hoy ni: " + error.message };

  revalidatePath("/admin/bundles");
  return { ok: true };
}

export async function deleteBundle(id: string): Promise<BundleResult> {
  if (!UUID.test(id)) return { error: "ID thik na." };
  const { supabase } = await requireAdmin();

  const { error } = await supabase.from("bundle_offers").delete().eq("id", id);
  if (error) return { error: "Delete hoy ni: " + error.message };

  revalidatePath("/admin/bundles");
  return { ok: true };
}