import { Suspense } from "react";
import { connection } from "next/server";
import CatalogView from "@/components/CatalogView";
import { getCatalog, parseParams, filterAndSort } from "@/lib/shop";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function SearchContent({ searchParams }: { searchParams: SP }) {
  await connection();
  const params = parseParams(await searchParams);
  const catalog = await getCatalog();
  const products = params.q ? filterAndSort(catalog, params) : [];

  return (
    <CatalogView
      title="Search"
      basePath="/search"
      params={params}
      catalog={catalog}
      products={products}
      showSearch
    />
  );
}

export default function SearchPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}