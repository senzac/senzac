import { Suspense } from "react";
import HeroBanners from "@/components/HeroBanners";
import ProductSection from "@/components/ProductSection";
import CollectionsSection from "@/components/CollectionsSection";
import BrandStory from "@/components/BrandStory";

export default function Home() {
  return (
    <main>
      <Suspense
        fallback={<div className="aspect-[4/3] w-full bg-line md:aspect-[16/7]" />}
      >
        <HeroBanners />
      </Suspense>

      <Suspense fallback={<div className="h-64" />}>
        <ProductSection title="New Arrivals" mode="new" />
      </Suspense>

      <Suspense fallback={<div className="h-64" />}>
        <ProductSection title="Best Sellers" mode="featured" />
      </Suspense>

      <Suspense fallback={<div className="h-64" />}>
        <CollectionsSection />
      </Suspense>

      <Suspense fallback={<div className="h-48" />}>
        <BrandStory />
      </Suspense>
    </main>
  );
}