import { createClient } from "@/lib/supabase/server";
import type { CardProduct } from "@/components/ProductCard";

export type CatalogCollection = { id: string; name: string; slug: string };

export type CatalogProduct = CardProduct & {
  category: string | null;
  keywords: string | null;
  created_at: string;
  sizes: string[];
  colors: string[];
  collectionIds: string[];
  collectionNames: string[];
  effectivePrice: number;
  bestRank: number;
};

export type Catalog = {
  products: CatalogProduct[];
  collections: CatalogCollection[];
  sizes: string[];
  colors: string[];
};

export type ShopParams = {
  q: string;
  sizes: string[];
  colors: string[];
  min?: number;
  max?: number;
  sort: string;
};

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const SORTS = ["newest", "price_asc", "price_desc", "best"];

type SP = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function list(v: string | string[] | undefined) {
  const arr = Array.isArray(v) ? v : v ? [v] : [];
  return arr
    .map((s) => String(s).trim())
    .filter(Boolean)
    .slice(0, 20);
}

function num(v: string | string[] | undefined) {
  const s = first(v).trim();
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function parseParams(sp: SP): ShopParams {
  const sort = first(sp.sort).trim();
  return {
    q: first(sp.q).trim().slice(0, 100),
    sizes: list(sp.size),
    colors: list(sp.color),
    min: num(sp.min),
    max: num(sp.max),
    sort: SORTS.includes(sort) ? sort : "",
  };
}

export async function getCatalog(): Promise<Catalog> {
  const supabase = await createClient();

  const [products, variants, links, collections, best] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, price, discount_price, front_image_url, back_image_url, category, keywords, created_at"
      )
      .eq("is_active", true)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("product_variants")
      .select("product_id, size, color")
      .eq("is_active", true)
      .limit(1000),
    supabase
      .from("product_collections")
      .select("product_id, collection_id")
      .limit(1000),
    supabase
      .from("collections")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase.rpc("best_selling_products"),
  ]);

  const collectionList = (collections.data ?? []) as CatalogCollection[];
  const collectionById = new Map(collectionList.map((c) => [c.id, c]));

  const sizesBy = new Map<string, Set<string>>();
  const colorsBy = new Map<string, Set<string>>();
  for (const v of variants.data ?? []) {
    const pid = v.product_id as string;
    if (!sizesBy.has(pid)) sizesBy.set(pid, new Set());
    if (!colorsBy.has(pid)) colorsBy.set(pid, new Set());
    sizesBy.get(pid)!.add(String(v.size));
    colorsBy.get(pid)!.add(String(v.color));
  }

  const colsBy = new Map<string, CatalogCollection[]>();
  for (const l of links.data ?? []) {
    const c = collectionById.get(l.collection_id as string);
    if (!c) continue;
    const pid = l.product_id as string;
    if (!colsBy.has(pid)) colsBy.set(pid, []);
    colsBy.get(pid)!.push(c);
  }

  const rankBy = new Map<string, number>();
  for (const b of (best.data ?? []) as {
    product_id: string;
    rank: number | string;
  }[]) {
    rankBy.set(b.product_id, Number(b.rank));
  }

  const allSizes = new Set<string>();
  const allColors = new Map<string, string>();

  const items: CatalogProduct[] = (products.data ?? []).map((p) => {
    const price = Number(p.price);
    const discount =
      p.discount_price !== null ? Number(p.discount_price) : null;
    const sizes = Array.from(sizesBy.get(p.id as string) ?? []);
    const colors = Array.from(colorsBy.get(p.id as string) ?? []);
    sizes.forEach((s) => allSizes.add(s));
    colors.forEach((c) => {
      if (!allColors.has(c.toLowerCase())) allColors.set(c.toLowerCase(), c);
    });
    const cols = colsBy.get(p.id as string) ?? [];

    return {
      id: p.id as string,
      name: p.name as string,
      slug: p.slug as string,
      price,
      discount_price: discount,
      front_image_url: p.front_image_url as string | null,
      back_image_url: p.back_image_url as string | null,
      category: p.category as string | null,
      keywords: p.keywords as string | null,
      created_at: p.created_at as string,
      sizes,
      colors,
      collectionIds: cols.map((c) => c.id),
      collectionNames: cols.map((c) => c.name),
      effectivePrice: discount !== null && discount < price ? discount : price,
      bestRank: rankBy.get(p.id as string) ?? 999999,
    };
  });

  const sizeRank = (s: string) => {
    const i = SIZE_ORDER.indexOf(s.toUpperCase());
    return i === -1 ? 99 : i;
  };

  return {
    products: items,
    collections: collectionList,
    sizes: Array.from(allSizes).sort((a, b) => sizeRank(a) - sizeRank(b)),
    colors: Array.from(allColors.values()).sort((a, b) =>
      a.toLowerCase().localeCompare(b.toLowerCase())
    ),
  };
}

function searchTerms(q: string) {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .filter(Boolean)
    .slice(0, 6);
}

// Protita word naam, category, keyword ba collection-er kothao thakte hobe
function matchScore(p: CatalogProduct, terms: string[]): number | null {
  if (terms.length === 0) return 0;
  const name = p.name.toLowerCase();
  const category = (p.category ?? "").toLowerCase();
  const keywords = (p.keywords ?? "").toLowerCase();
  const cols = p.collectionNames.join(" ").toLowerCase();

  let score = 0;
  for (const t of terms) {
    let s = 0;
    if (name.includes(t)) s += 3;
    if (category.includes(t)) s += 2;
    if (keywords.includes(t)) s += 2;
    if (cols.includes(t)) s += 1;
    if (s === 0) return null;
    score += s;
  }
  return score;
}

export function filterAndSort(
  catalog: Catalog,
  params: ShopParams,
  collectionSlug?: string
): CatalogProduct[] {
  let pool = catalog.products;

  if (collectionSlug) {
    const c = catalog.collections.find((x) => x.slug === collectionSlug);
    if (!c) return [];
    pool = pool.filter((p) => p.collectionIds.includes(c.id));
  }

  const terms = searchTerms(params.q);
  const sizes = params.sizes.map((s) => s.toLowerCase());
  const colors = params.colors.map((c) => c.toLowerCase());

  const scored: { p: CatalogProduct; score: number }[] = [];
  for (const p of pool) {
    const score = matchScore(p, terms);
    if (score === null) continue;
    if (
      sizes.length > 0 &&
      !p.sizes.some((s) => sizes.includes(s.toLowerCase()))
    ) {
      continue;
    }
    if (
      colors.length > 0 &&
      !p.colors.some((c) => colors.includes(c.toLowerCase()))
    ) {
      continue;
    }
    if (params.min !== undefined && p.effectivePrice < params.min) continue;
    if (params.max !== undefined && p.effectivePrice > params.max) continue;
    scored.push({ p, score });
  }

  const time = (p: CatalogProduct) => Date.parse(p.created_at) || 0;
  const bySort = params.sort || (terms.length > 0 ? "relevance" : "newest");

  scored.sort((a, b) => {
    switch (bySort) {
      case "price_asc":
        return a.p.effectivePrice - b.p.effectivePrice;
      case "price_desc":
        return b.p.effectivePrice - a.p.effectivePrice;
      case "best":
        return a.p.bestRank - b.p.bestRank || time(b.p) - time(a.p);
      case "relevance":
        return b.score - a.score || time(b.p) - time(a.p);
      default:
        return time(b.p) - time(a.p);
    }
  });

  return scored.map((s) => s.p);
}