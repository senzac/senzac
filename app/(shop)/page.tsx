import { Suspense } from "react";
import HeroBanners from "@/components/HeroBanners";
import TrustStrip from "@/components/TrustStrip";
import CollectionsSection from "@/components/CollectionsSection";
import ProductSection from "@/components/ProductSection";
import MarqueeBand from "@/components/MarqueeBand";
import BundleBanner from "@/components/BundleBanner";
import BrandStory from "@/components/BrandStory";

function Skeleton({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} />;
}

export default function Home() {
  return (
    <main>
      <Suspense fallback={<Skeleton className="aspect-[4/3] w-full md:aspect-[16/7]" />}>
        <HeroBanners />
      </Suspense>

      <TrustStrip />

      <Suspense fallback={<Skeleton className="mx-4 my-10 h-64 md:mx-8" />}>
        <CollectionsSection />
      </Suspense>

      <Suspense fallback={<Skeleton className="mx-4 my-10 h-96 md:mx-8" />}>
        <ProductSection
          eyebrow="Just dropped"
          title="New Arrivals"
          href="/shop"
          mode="new"
        />
      </Suspense>

      <MarqueeBand />

      <Suspense fallback={<Skeleton className="mx-4 my-10 h-96 md:mx-8" />}>
        <ProductSection
          eyebrow="Most loved"
          title="Best Sellers"
          href="/shop?sort=best"
          mode="featured"
        />
      </Suspense>

      <Suspense fallback={null}>
        <BundleBanner />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <BrandStory />
      </Suspense>
    </main>
  );
}