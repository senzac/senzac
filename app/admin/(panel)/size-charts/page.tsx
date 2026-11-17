import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import TemplatesManager from "./TemplatesManager";

export default async function SizeChartsPage() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("size_chart_templates")
    .select("id, name, chart")
    .order("name", { ascending: true });

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Size chart templates</h1>
      <p className="mb-6 text-sm text-muted">
        Ekbar template banao, tarpor jekono product-er edit page theke load
        koro. Product-e load korar por seta shudhu oi product-er nijer chart.
      </p>
      <TemplatesManager templates={data ?? []} />
    </div>
  );
}