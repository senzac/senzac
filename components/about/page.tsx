import { Suspense } from "react";
import { connection } from "next/server";
import { getSiteSettings } from "@/lib/site-data";
import TextPage from "@/components/TextPage";

async function Content() {
  await connection();
  const s = await getSiteSettings();
  return <TextPage title="About SENZAC" text={s.pages.about} />;
}

export default function AboutPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content />
    </Suspense>
  );
}