"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type CollectionResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function imageOk(url: string) {
  if (!url) return true;
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/`;
  return url.startsWith(base);
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/collections");
  revalidatePath("/admin/collections");
}

export async function createCollection(
  formData: FormData
): Promise<CollectionResult> {
  const { supabase } = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "").trim() || name);
  const description = String(formData.get("description") ?? "").trim().slice(0, 120);
  const image = String(formData.get("image_url") ?? "");

  if (!name) return { error: "Please enter the collection name." };
  if (!slug) return { error: "Could not create a slug. Please enter a name or slug in English." };
  if (!imageOk(image)) return { error: "Invalid image URL." };

  const { data: last } = await supabase
    .from("collections")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  const next = ((last?.[0]?.sort_order as number | undefined) ?? -1) + 1;

  const { error } = await supabase.from("collections").insert({
    name,
    slug,
    description: description || null,
    image_url: image || null,
    is_active: formData.get("is_active") === "on",
    sort_order: next,
  });

  if (error) {
    if (error.code === "23505") return { error: "This slug is already in use." };
    return { error: "Could not save: " + error.message };
  }

  refresh();
  return { ok: true };
}

export async function updateCollection(
  id: string,
  formData: FormData
): Promise<CollectionResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "").trim() || name);
  const description = String(formData.get("description") ?? "").trim().slice(0, 120);
  const image = String(formData.get("image_url") ?? "");

  if (!name) return { error: "Please enter the collection name." };
  if (!slug) return { error: "Could not create a slug." };
  if (!imageOk(image)) return { error: "Invalid image URL." };

  const update: Record<string, unknown> = {
    name,
    slug,
    description: description || null,
    is_active: formData.get("is_active") === "on",
  };
  if (image) update.image_url = image;

  const { error } = await supabase
    .from("collections")
    .update(update)
    .eq("id", id);

  if (error) {
    if (error.code === "23505") return { error: "This slug is already in use." };
    return { error: "Could not save: " + error.message };
  }

  refresh();
  return { ok: true };
}

export async function moveCollection(
  id: string,
  direction: "up" | "down"
): Promise<CollectionResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();

  const { data } = await supabase
    .from("collections")
    .select("id")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const ids = (data ?? []).map((r) => r.id as string);
  const i = ids.indexOf(id);
  if (i === -1) return { error: "Collection not found." };

  const j = direction === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= ids.length) return { ok: true };

  [ids[i], ids[j]] = [ids[j], ids[i]];

  for (let k = 0; k < ids.length; k++) {
    const { error } = await supabase
      .from("collections")
      .update({ sort_order: k })
      .eq("id", ids[k]);
    if (error) return { error: "Could not save the order: " + error.message };
  }

  refresh();
  return { ok: true };
}

export async function deleteCollection(id: string): Promise<CollectionResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();

  const { error } = await supabase.from("collections").delete().eq("id", id);
  if (error) return { error: "Could not delete: " + error.message };

  refresh();
  return { ok: true };
}