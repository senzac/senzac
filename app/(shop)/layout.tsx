import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex-1">{children}</div>
      <Suspense fallback={<div className="mt-20 h-40" />}>
        <Footer />
      </Suspense>
    </div>
  );
}