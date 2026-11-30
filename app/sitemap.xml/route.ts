import { createPublicClient } from "@/lib/supabase/public";

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function GET(request: Request) {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
  ).replace(/\/$/, "");

  const supabase = createPublicClient();

  const [{ data: products }, { data: collections }] = await Promise.all([
    supabase
      .from("products")
      .select("slug, updated_at")
      .eq("is_active", true)
      .eq("is_archived", false)
      .limit(1000),
    supabase
      .from("collections")
      .select("slug, created_at")
      .eq("is_active", true)
      .limit(200),
  ]);

  const statics = [
    "",
    "/shop",
    "/collections",
    "/about",
    "/contact",
    "/track-order",
    "/policies/shipping",
    "/policies/returns",
    "/policies/privacy",
    "/policies/terms",
  ];

  const urls: string[] = [
    ...statics.map((p) => `<url><loc>${esc(base + p)}</loc></url>`),
    ...(collections ?? []).map(
      (c) =>
        `<url><loc>${esc(`${base}/collections/${c.slug}`)}</loc><lastmod>${new Date(
          c.created_at as string
        ).toISOString()}</lastmod></url>`
    ),
    ...(products ?? []).map(
      (p) =>
        `<url><loc>${esc(`${base}/products/${p.slug}`)}</loc><lastmod>${new Date(
          (p.updated_at as string) ?? Date.now()
        ).toISOString()}</lastmod></url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}