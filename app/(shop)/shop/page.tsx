import { Suspense } from "react";
import { connection } from "next/server";
import CatalogView from "@/components/CatalogView";
import { getCatalog, parseParams, filterAndSort } from "@/lib/shop";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function ShopContent({ searchParams }: { searchParams: SP }) {
  await connection();
  const params = parseParams(await searchParams);
  const catalog = await getCatalog();
  const products = filterAndSort(catalog, params);

  return (
    <CatalogView
      title="Shop"
      basePath="/shop"
      params={params}
      catalog={catalog}
      products={products}
    />
  );
}

export default function ShopPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <ShopContent searchParams={searchParams} />
    </Suspense>
  );
}