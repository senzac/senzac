import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import CollectionsManager from "./CollectionsManager";

export default async function CollectionsPage() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("collections")
    .select("id, name, slug, description, image_url, is_active")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Collections</h1>
      <p className="mb-6 text-sm text-muted">
        Collections appear on the homepage in a bento layout. Use the arrows to
        change the order. Best result with 5 collections: the first becomes the
        tall tile.
      </p>
      <CollectionsManager collections={data ?? []} />
    </div>
  );
}