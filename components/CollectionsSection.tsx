import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/SectionHeading";
import Reveal from "@/components/Reveal";

type Col = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  description: string | null;
};

// Protita 5-ta collection-er bento pattern (desktop 12 column)
const FIVE = [
  "col-span-2 row-span-2 md:col-span-4 md:row-span-2",
  "col-span-2 md:col-span-6",
  "col-span-1 md:col-span-2",
  "col-span-1 md:col-span-4",
  "col-span-2 md:col-span-4",
];

// Baki thaka 1-4 ta collection-er jonno
const REST: Record<number, string[]> = {
  1: ["col-span-2 md:col-span-12"],
  2: ["col-span-1 md:col-span-6", "col-span-1 md:col-span-6"],
  3: [
    "col-span-2 md:col-span-4",
    "col-span-1 md:col-span-4",
    "col-span-1 md:col-span-4",
  ],
  4: [
    "col-span-1 md:col-span-6",
    "col-span-1 md:col-span-6",
    "col-span-1 md:col-span-6",
    "col-span-1 md:col-span-6",
  ],
};

function layoutFor(total: number): string[] {
  const out: string[] = [];
  const full = Math.floor(total / 5);
  for (let i = 0; i < full; i++) out.push(...FIVE);
  const rest = total % 5;
  if (rest > 0) out.push(...REST[rest]);
  return out;
}

export default async function CollectionsSection() {
  await connection();

  const supabase = await createClient();

  const { data } = await supabase
    .from("collections")
    .select("id, name, slug, image_url, description")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const collections = (data ?? []) as Col[];
  const classes = layoutFor(collections.length);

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
        <div className="grid auto-rows-[170px] grid-cols-2 gap-2 md:auto-rows-[240px] md:grid-cols-12 md:gap-3 lg:auto-rows-[290px]">
          {collections.map((c, i) => {
            const cls = classes[i];
            const compact = cls.includes("md:col-span-2");
            return (
              <Reveal key={c.id} delay={(i % 5) * 80} className={cls}>
                <Link
                  href={`/collections/${c.slug}`}
                  className="group relative block h-full w-full overflow-hidden bg-foreground"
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                  <div
                    className={`absolute inset-x-0 bottom-0 text-white ${
                      compact ? "p-3" : "p-4 md:p-6"
                    }`}
                  >
                    <p
                      className={`font-brand font-semibold uppercase leading-none tracking-[0.06em] ${
                        compact
                          ? "text-lg md:text-xl"
                          : "text-xl md:text-3xl"
                      }`}
                    >
                      {c.name}
                    </p>
                    {c.description && !compact && (
                      <p className="mt-1.5 line-clamp-2 text-xs opacity-80 md:text-[13px]">
                        {c.description}
                      </p>
                    )}
                    <span className="mt-2 inline-block text-lg transition-transform duration-500 group-hover:translate-x-2 md:mt-3">
                      &rarr;
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}