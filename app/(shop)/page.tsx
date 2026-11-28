import { Suspense } from "react";
import { connection } from "next/server";
import { getHomepageLayout } from "@/lib/site-data";
import type { HomeSectionId } from "@/lib/homepage";
import HeroMarker from "@/components/HeroMarker";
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

function renderSection(id: HomeSectionId) {
  switch (id) {
    case "hero":
      return (
        <Suspense
          fallback={
            <Skeleton className="aspect-[4/3] w-full md:aspect-auto md:h-[calc(100svh-7rem)]" />
          }
        >
          <HeroBanners />
        </Suspense>
      );
    case "trust":
      return <TrustStrip />;
    case "collections":
      return (
        <Suspense fallback={<Skeleton className="mx-4 my-10 h-64 md:mx-8" />}>
          <CollectionsSection />
        </Suspense>
      );
    case "new":
      return (
        <Suspense fallback={<Skeleton className="mx-4 my-10 h-96 md:mx-8" />}>
          <ProductSection
            eyebrow="Just dropped"
            title="New Arrivals"
            href="/shop"
            mode="new"
          />
        </Suspense>
      );
    case "marquee":
      return <MarqueeBand />;
    case "best":
      return (
        <Suspense fallback={<Skeleton className="mx-4 my-10 h-96 md:mx-8" />}>
          <ProductSection
            eyebrow="Most loved"
            title="Best Sellers"
            href="/shop?sort=best"
            mode="featured"
          />
        </Suspense>
      );
    case "bundles":
      return (
        <Suspense fallback={null}>
          <BundleBanner />
        </Suspense>
      );
    case "story":
      return (
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <BrandStory />
        </Suspense>
      );
  }
}

async function HomeSections() {
  await connection();
  const sections = (await getHomepageLayout()).filter((s) => s.enabled);

  // Banner prothome thakle header banner-er upor boshe (Prada-style)
  const heroFirst = sections[0]?.id === "hero";

  return (
    <main className={heroFirst ? "-mt-14 md:-mt-16" : ""}>
      {heroFirst && <HeroMarker />}
      {sections.map((s) => (
        <div key={s.id}>{renderSection(s.id)}</div>
      ))}
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<Skeleton className="h-screen w-full" />}>
      <HomeSections />
    </Suspense>
  );
}