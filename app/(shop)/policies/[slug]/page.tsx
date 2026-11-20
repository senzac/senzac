import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getSiteSettings } from "@/lib/site-data";
import { POLICY_TITLES } from "@/lib/site-settings";
import TextPage from "@/components/TextPage";

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const title = POLICY_TITLES[slug];
  if (!title) notFound();

  const s = await getSiteSettings();
  const text = s.pages[slug as "shipping" | "returns" | "privacy" | "terms"];
  return <TextPage title={title} text={text} />;
}

export default function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content params={params} />
    </Suspense>
  );
}