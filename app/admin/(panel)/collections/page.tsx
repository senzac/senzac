import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import CollectionsManager from "./CollectionsManager";

export default async function CollectionsPage() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("collections")
    .select("id, name, slug, image_url, is_active")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Collections</h1>
      <CollectionsManager collections={data ?? []} />
    </div>
  );
}