"use server";

import { createClient } from "@/lib/supabase/server";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getWishlist(): Promise<{
  loggedIn: boolean;
  ids: string[];
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { loggedIn: false, ids: [] };

  const { data } = await supabase
    .from("wishlists")
    .select("product_id")
    .eq("user_id", user.id)
    .limit(500);

  return {
    loggedIn: true,
    ids: (data ?? []).map((r) => r.product_id as string),
  };
}

export async function setWishlist(
  productId: string,
  wanted: boolean
): Promise<{ ok?: boolean; error?: string; notLoggedIn?: boolean }> {
  if (!UUID.test(productId)) return { error: "Invalid product." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { notLoggedIn: true };

  if (wanted) {
    const { error } = await supabase
      .from("wishlists")
      .upsert(
        { user_id: user.id, product_id: productId },
        { onConflict: "user_id,product_id", ignoreDuplicates: true }
      );
    if (error) return { error: "Could not save." };
  } else {
    const { error } = await supabase
      .from("wishlists")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId);
    if (error) return { error: "Could not remove." };
  }
  return { ok: true };
}