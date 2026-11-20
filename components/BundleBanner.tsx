import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import Reveal from "@/components/Reveal";

function taka(n: number) {
  return "\u09F3" + Number(n).toLocaleString("en-US");
}

export default async function BundleBanner() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("bundle_offers")
    .select("id, quantity, total_price")
    .eq("is_active", true)
    .is("product_id", null)
    .order("quantity", { ascending: true })
    .limit(4);

  const offers = data ?? [];
  if (offers.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
      <Reveal>
        <div className="grid items-center gap-8 border border-foreground bg-white p-6 md:grid-cols-[1fr_1.4fr] md:gap-12 md:p-12">
          <div>
            <p className="mb-3 text-[11px] uppercase tracking-[0.3em] text-muted">
              Bundle offers
            </p>
            <h2 className="font-brand text-4xl font-semibold uppercase leading-none tracking-[0.08em] md:text-6xl">
              Buy more.
              <br />
              Save more.
            </h2>
            <Link
              href="/shop"
              className="mt-6 inline-block bg-foreground px-8 py-3 text-xs uppercase tracking-[0.2em] text-background transition-opacity hover:opacity-80"
            >
              Shop now
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {offers.map((o) => (
              <div
                key={o.id}
                className="border border-line p-4 text-center transition-colors hover:border-foreground"
              >
                <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
                  Buy {o.quantity}
                </p>
                <p className="mt-2 font-brand text-2xl font-semibold md:text-3xl">
                  {taka(Number(o.total_price))}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}