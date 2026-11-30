"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

export type ReviewResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = ["pending", "approved", "hidden"];

function refresh() {
  revalidatePath("/admin/reviews");
}

function checkFields(name: string, rating: number, comment: string) {
  if (name.length < 2 || name.length > 60) return "Naam 2-60 akkhor-er dao.";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return "Rating 1 theke 5-er moddhe dao.";
  }
  if (comment.length > 800) return "Review 800 akkhor-er moddhe dao.";
  return null;
}

export async function setReviewStatus(
  id: string,
  status: string
): Promise<ReviewResult> {
  if (!UUID.test(id) || !STATUSES.includes(status)) return { error: "Invalid." };
  const { supabase } = await requireAdmin();

  const { error } = await supabase.from("reviews").update({ status }).eq("id", id);
  if (error) return { error: "Could not update: " + error.message };

  refresh();
  return { ok: true };
}

export async function updateReview(
  id: string,
  data: { name: string; rating: number; comment: string }
): Promise<ReviewResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const name = data.name.trim();
  const comment = data.comment.trim();
  const rating = Number(data.rating);

  const problem = checkFields(name, rating, comment);
  if (problem) return { error: problem };

  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from("reviews")
    .update({ name, rating, comment: comment || null })
    .eq("id", id);
  if (error) return { error: "Could not save: " + error.message };

  refresh();
  return { ok: true };
}

export async function deleteReview(id: string): Promise<ReviewResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireAdmin();

  const { error } = await supabase.from("reviews").delete().eq("id", id);
  if (error) return { error: "Could not delete: " + error.message };

  refresh();
  return { ok: true };
}

export async function addReview(data: {
  productId: string;
  name: string;
  rating: number;
  comment: string;
}): Promise<ReviewResult> {
  if (!UUID.test(data.productId)) return { error: "Product select koro." };
  const name = data.name.trim();
  const comment = data.comment.trim();
  const rating = Number(data.rating);

  const problem = checkFields(name, rating, comment);
  if (problem) return { error: problem };

  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("reviews").insert({
    product_id: data.productId,
    name,
    rating,
    comment: comment || null,
    status: "approved",
    is_verified: false,
  });
  if (error) return { error: "Could not save: " + error.message };

  refresh();
  return { ok: true };
}