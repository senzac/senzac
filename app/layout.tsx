import { Suspense } from "react";
import AnnouncementBar from "@/components/AnnouncementBar";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <div className="flex-1">{children}</div>
      <Suspense fallback={<div className="mt-20 h-40" />}>
        <Footer />
      </Suspense>
    </div>
  );
}