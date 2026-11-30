import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseMarketing } from "@/lib/marketing-types";
import MarketingForm from "./MarketingForm";

export default async function MarketingPage() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "marketing")
    .maybeSingle();

  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://your-domain.com").replace(
    /\/$/,
    ""
  );

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Ads &amp; Tracking</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Facebook ar Google ad chalanor jonno ja ja lagbe. ID boshale website
        nijei ei event pathabe: <strong>PageView, ViewContent, AddToCart,
        InitiateCheckout, Purchase</strong>.
      </p>

      <MarketingForm initial={parseMarketing(data?.value)} />

      <section className="mt-10 max-w-3xl border border-line bg-white p-5">
        <h2 className="mb-1 text-sm font-medium uppercase tracking-wider">
          Product feed ar sitemap
        </h2>
        <p className="mb-4 text-xs text-muted">
          Website live (public) hole ei link-gulo Facebook ar Google-e dao. Ekhon
          localhost-e e kaj korbe na.
        </p>
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">
              Product feed (Facebook Catalog + Google Merchant Center)
            </dt>
            <dd className="mt-1 break-all font-mono text-xs">
              {site}/feed/products.xml
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">
              Sitemap (Google Search Console)
            </dt>
            <dd className="mt-1 break-all font-mono text-xs">
              {site}/sitemap.xml
            </dd>
          </div>
        </dl>

        <ol className="mt-5 list-decimal space-y-1.5 pl-5 text-xs text-muted">
          <li>
            <strong>Facebook:</strong> Commerce Manager &gt; Catalog &gt; Data
            sources &gt; Data feed &gt; Scheduled feed e feed link dao.
          </li>
          <li>
            <strong>Google:</strong> Merchant Center &gt; Products &gt; Feeds &gt;
            Add feed &gt; Scheduled fetch e feed link dao.
          </li>
          <li>
            <strong>Search Console:</strong> Sitemaps e sitemap link dao.
          </li>
          <li>
            Ad chalale <strong>Privacy Policy</strong>-te likhe dio je tumi
            Analytics/Pixel use koro (Admin &gt; Settings).
          </li>
        </ol>
      </section>
    </div>
  );
}