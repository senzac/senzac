import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import CatalogView from "@/components/CatalogView";
import { getCatalog, parseParams, filterAndSort } from "@/lib/shop";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function CollectionContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: SP;
}) {
  await connection();

  const { slug } = await params;
  if (!/^[a-z0-9-]+$/.test(slug)) notFound();

  const catalog = await getCatalog();
  const collection = catalog.collections.find((c) => c.slug === slug);
  if (!collection) notFound();

  const parsed = parseParams(await searchParams);
  const products = filterAndSort(catalog, parsed, slug);

  return (
    <CatalogView
      title={collection.name}
      basePath={`/collections/${slug}`}
      params={parsed}
      catalog={catalog}
      products={products}
    />
  );
}

export default function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: SP;
}) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <CollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}