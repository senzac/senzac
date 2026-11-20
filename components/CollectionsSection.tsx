import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/SectionHeading";
import Reveal from "@/components/Reveal";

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
    <section className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-16">
      <SectionHeading
        eyebrow="Shop by"
        title="Collections"
        href="/collections"
        linkLabel="See all"
      />

      {collections.length === 0 ? (
        <p className="text-sm text-muted">Collections coming soon.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {collections.map((c, i) => (
            <Reveal key={c.id} delay={(i % 3) * 90}>
              <Link
                href={`/collections/${c.slug}`}
                className="group relative block aspect-[4/5] overflow-hidden bg-foreground"
              >
                {c.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.image_url}
                    alt={c.name}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                    loading="lazy"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white md:p-6">
                  <p className="font-brand text-xl font-semibold uppercase tracking-[0.1em] md:text-3xl">
                    {c.name}
                  </p>
                  <p className="mt-1 translate-y-1 text-[11px] uppercase tracking-[0.2em] opacity-80 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                    Shop now &rarr;
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}