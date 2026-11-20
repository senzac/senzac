import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function CollectionsSection() {
  await connection();

  const supabase = await createClient();

  const { data } = await supabase
    .from("collections")
    .select("id, name, slug, image_url")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const collections = data ?? [];

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-12">
      <h2 className="mb-6 text-center font-brand text-2xl font-semibold uppercase tracking-[0.15em] md:mb-8 md:text-3xl">
        Collections
      </h2>

      {collections.length === 0 ? (
        <p className="text-center text-sm text-muted">
          Collections coming soon.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {collections.map((c) => (
            <Link
              key={c.id}
              href={`/collections/${c.slug}`}
              className="group relative block aspect-[4/5] overflow-hidden bg-foreground"
            >
              {c.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.image_url}
                  alt={c.name}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                />
              )}
              <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/60 to-transparent p-3 md:p-4">
                <span className="text-center font-brand text-lg font-semibold uppercase tracking-[0.12em] text-white md:text-2xl md:tracking-[0.15em]">
                  {c.name}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}