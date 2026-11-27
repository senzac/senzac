"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type BannerResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MARKER = "/storage/v1/object/public/banner-images/";

type Sb = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

function imageOk(url: string) {
  return url.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}${MARKER}`);
}

async function removeFile(supabase: Sb, url: string | null) {
  if (!url) return;
  const i = url.indexOf(MARKER);
  if (i === -1) return;
  try {
    await supabase.storage
      .from("banner-images")
      .remove([decodeURIComponent(url.slice(i + MARKER.length))]);
  } catch {
    // file muchte na parle kichu hobe na
  }
}

async function parseLink(
  supabase: Sb,
  fd: FormData
): Promise<
  { error: string } | { link_type: string; link_id: string | null }
> {
  const type = String(fd.get("link_type") ?? "none");
  if (type === "none") return { link_type: "none", link_id: null };
  if (type !== "collection" && type !== "product") {
    return { error: "Invalid link type." };
  }

  const id = String(fd.get("link_id") ?? "");
  if (!UUID.test(id)) return { error: "Please select where the banner should link to." };

  const { data } = await supabase
    .from(type === "collection" ? "collections" : "products")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (!data) return { error: "The selected item was not found." };

  return { link_type: type, link_id: id };
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/banners");
}

export async function createBanner(fd: FormData): Promise<BannerResult> {
  const { supabase } = await requireAdmin();

  const image = String(fd.get("image_url") ?? "");
  const mobile = String(fd.get("mobile_image_url") ?? "");
  if (!image || !imageOk(image)) return { error: "Please add a desktop banner image." };
  if (mobile && !imageOk(mobile)) return { error: "Invalid mobile image." };

  const link = await parseLink(supabase, fd);
  if ("error" in link) return { error: link.error };

  const { data: last } = await supabase
    .from("banners")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  const next = ((last?.[0]?.sort_order as number | undefined) ?? -1) + 1;

  const { error } = await supabase.from("banners").insert({
    image_url: image,
    mobile_image_url: mobile || null,
    link_type: link.link_type,
    link_id: link.link_id,
    is_active: fd.get("is_active") === "on",
    sort_order: next,
  });
  if (error) return { error: "Could not save: " + error.message };

  refresh();
  return { ok: true };
}

export async function updateBanner(
  id: string,
  fd: FormData
): Promise<BannerResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();

  const link = await parseLink(supabase, fd);
  if ("error" in link) return { error: link.error };

  const newImage = String(fd.get("image_url") ?? "");
  const newMobile = String(fd.get("mobile_image_url") ?? "");
  const removeMobile = fd.get("remove_mobile") === "on";

  if (newImage && !imageOk(newImage)) return { error: "Invalid image URL." };
  if (newMobile && !imageOk(newMobile)) return { error: "Invalid mobile image." };

  const { data: old } = await supabase
    .from("banners")
    .select("image_url, mobile_image_url")
    .eq("id", id)
    .maybeSingle();

  const update: Record<string, unknown> = {
    link_type: link.link_type,
    link_id: link.link_id,
    is_active: fd.get("is_active") === "on",
  };
  if (newImage) update.image_url = newImage;
  if (newMobile) update.mobile_image_url = newMobile;
  else if (removeMobile) update.mobile_image_url = null;

  const { error } = await supabase.from("banners").update(update).eq("id", id);
  if (error) return { error: "Could not save: " + error.message };

  if (newImage && old?.image_url && old.image_url !== newImage) {
    await removeFile(supabase, old.image_url as string);
  }
  if ((newMobile || removeMobile) && old?.mobile_image_url) {
    if (old.mobile_image_url !== newMobile) {
      await removeFile(supabase, old.mobile_image_url as string);
    }
  }

  refresh();
  return { ok: true };
}

export async function moveBanner(
  id: string,
  direction: "up" | "down"
): Promise<BannerResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();

  const { data } = await supabase
    .from("banners")
    .select("id")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const ids = (data ?? []).map((r) => r.id as string);
  const i = ids.indexOf(id);
  if (i === -1) return { error: "Banner not found." };

  const j = direction === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= ids.length) return { ok: true };

  [ids[i], ids[j]] = [ids[j], ids[i]];

  for (let k = 0; k < ids.length; k++) {
    const { error } = await supabase
      .from("banners")
      .update({ sort_order: k })
      .eq("id", ids[k]);
    if (error) return { error: "Could not save the order: " + error.message };
  }

  refresh();
  return { ok: true };
}

export async function deleteBanner(id: string): Promise<BannerResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();

  const { data: old } = await supabase
    .from("banners")
    .select("image_url, mobile_image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("banners").delete().eq("id", id);
  if (error) return { error: "Could not delete: " + error.message };

  await removeFile(supabase, (old?.image_url as string | null) ?? null);
  await removeFile(supabase, (old?.mobile_image_url as string | null) ?? null);

  refresh();
  return { ok: true };
}