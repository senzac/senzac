import { Suspense } from "react";
import CollectionsSection from "@/components/CollectionsSection";

export default function CollectionsPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <CollectionsSection />
    </Suspense>
  );
}