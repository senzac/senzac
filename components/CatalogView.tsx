import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import type { Catalog, CatalogProduct, ShopParams } from "@/lib/shop";

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

export default function CatalogView({
  title,
  basePath,
  params,
  catalog,
  products,
  showSearch = false,
}: {
  title: string;
  basePath: string;
  params: ShopParams;
  catalog: Catalog;
  products: CatalogProduct[];
  showSearch?: boolean;
}) {
  const selSizes = params.sizes.map((s) => s.toLowerCase());
  const selColors = params.colors.map((c) => c.toLowerCase());
  const filtersActive =
    selSizes.length > 0 ||
    selColors.length > 0 ||
    params.min !== undefined ||
    params.max !== undefined ||
    params.sort !== "";

  const clearHref =
    showSearch && params.q
      ? `${basePath}?q=${encodeURIComponent(params.q)}`
      : basePath;

  const waitingForQuery = showSearch && !params.q;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <h1 className="mb-8 text-center font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        {title}
      </h1>

      <form method="get" action={basePath} className="mb-8">
        {showSearch && (
          <div className="mx-auto mb-4 flex max-w-xl gap-2">
            <input
              name="q"
              defaultValue={params.q}
              placeholder="Search products, categories, collections"
              className={inputClass}
              autoFocus
            />
            <button
              type="submit"
              className="bg-foreground px-5 text-sm uppercase tracking-wider text-background"
            >
              Search
            </button>
          </div>
        )}

        <details open={filtersActive} className="border border-line bg-white">
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium uppercase tracking-wider">
            Filters &amp; Sort
          </summary>

          <div className="grid gap-6 border-t border-line p-4 md:grid-cols-4">
            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-muted">
                Sort by
              </p>
              <select
                name="sort"
                defaultValue={params.sort}
                className={inputClass}
              >
                <option value="">
                  {showSearch ? "Best match" : "Newest"}
                </option>
                {showSearch && <option value="newest">Newest</option>}
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="best">Best Selling</option>
              </select>
            </div>

            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-muted">
                Size
              </p>
              {catalog.sizes.length === 0 ? (
                <p className="text-sm text-muted">-</p>
              ) : (
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  {catalog.sizes.map((s) => (
                    <label key={s} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        name="size"
                        value={s}
                        defaultChecked={selSizes.includes(s.toLowerCase())}
                      />
                      {s}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-muted">
                Color
              </p>
              {catalog.colors.length === 0 ? (
                <p className="text-sm text-muted">-</p>
              ) : (
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  {catalog.colors.map((c) => (
                    <label key={c} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        name="color"
                        value={c}
                        defaultChecked={selColors.includes(c.toLowerCase())}
                      />
                      {c}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-muted">
                Price (Tk)
              </p>
              <div className="flex items-center gap-2">
                <input
                  name="min"
                  type="number"
                  min="0"
                  placeholder="Min"
                  defaultValue={params.min ?? ""}
                  className={inputClass}
                />
                <span className="text-muted">-</span>
                <input
                  name="max"
                  type="number"
                  min="0"
                  placeholder="Max"
                  defaultValue={params.max ?? ""}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 border-t border-line p-4">
            <button
              type="submit"
              className="bg-foreground px-6 py-2 text-sm uppercase tracking-wider text-background"
            >
              Apply
            </button>
            <Link
              href={clearHref}
              className="border border-line px-6 py-2 text-sm uppercase tracking-wider"
            >
              Clear
            </Link>
          </div>
        </details>
      </form>

      {waitingForQuery ? (
        <p className="text-center text-sm text-muted">
          Product-er naam, category ba collection likhe search koro.
        </p>
      ) : (
        <>
          <p className="mb-6 text-sm text-muted">
            {products.length} product{products.length === 1 ? "" : "s"}
          </p>

          {products.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              Kono product pawa jay ni.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}