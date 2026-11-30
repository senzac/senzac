import { createPublicClient } from "@/lib/supabase/public";

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const money = (n: number) => `${Number(n).toFixed(2)} BDT`;

export async function GET(request: Request) {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
  ).replace(/\/$/, "");

  const supabase = createPublicClient();

  const [{ data: products }, { data: variants }] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, description, price, discount_price, front_image_url, back_image_url, category"
      )
      .eq("is_active", true)
      .eq("is_archived", false)
      .limit(1000),
    supabase
      .from("product_variants")
      .select("product_id, sku, size, color, stock, front_image_url, back_image_url")
      .eq("is_active", true)
      .limit(1000),
  ]);

  const byProduct = new Map<string, NonNullable<typeof variants>>();
  for (const v of variants ?? []) {
    const list = byProduct.get(v.product_id as string) ?? [];
    list.push(v);
    byProduct.set(v.product_id as string, list);
  }

  const items: string[] = [];

  for (const p of products ?? []) {
    const price = Number(p.price);
    const discount =
      p.discount_price !== null ? Number(p.discount_price) : null;
    const sale = discount !== null && discount < price ? discount : null;
    const desc =
      ((p.description as string | null) ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 4900) || (p.name as string);

    for (const v of byProduct.get(p.id as string) ?? []) {
      const image =
        (v.front_image_url as string | null) ??
        (p.front_image_url as string | null) ??
        (v.back_image_url as string | null) ??
        (p.back_image_url as string | null);
      if (!image) continue;

      const extra =
        (v.back_image_url as string | null) ??
        (p.back_image_url as string | null);

      items.push(`<item>
<g:id>${esc(v.sku as string)}</g:id>
<g:item_group_id>${esc(p.id as string)}</g:item_group_id>
<title>${esc(p.name as string)}</title>
<description>${esc(desc)}</description>
<link>${esc(`${base}/products/${p.slug}`)}</link>
<g:image_link>${esc(image)}</g:image_link>${
        extra && extra !== image
          ? `\n<g:additional_image_link>${esc(extra)}</g:additional_image_link>`
          : ""
      }
<g:availability>${Number(v.stock) > 0 ? "in stock" : "out of stock"}</g:availability>
<g:price>${money(price)}</g:price>${
        sale !== null ? `\n<g:sale_price>${money(sale)}</g:sale_price>` : ""
      }
<g:brand>SENZAC</g:brand>
<g:condition>new</g:condition>
<g:color>${esc(v.color as string)}</g:color>
<g:size>${esc(v.size as string)}</g:size>
<g:gender>unisex</g:gender>
<g:age_group>adult</g:age_group>
<g:google_product_category>Apparel &amp; Accessories &gt; Clothing &gt; Shirts &amp; Tops</g:google_product_category>
<g:identifier_exists>no</g:identifier_exists>
</item>`);
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>SENZAC</title>
<link>${esc(base)}</link>
<description>SENZAC - Premium streetwear from Bangladesh</description>
${items.join("\n")}
</channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}