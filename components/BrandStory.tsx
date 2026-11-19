import Image from "next/image";
import { connection } from "next/server";
import { getSiteSettings } from "@/lib/site-data";

export default async function BrandStory() {
  await connection();
  const s = await getSiteSettings();

  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center md:px-8">
        <Image
          src="/logo/icon-black.svg"
          alt=""
          width={56}
          height={56}
          className="mx-auto"
        />
        <h2 className="mt-6 font-brand text-3xl font-semibold uppercase tracking-[0.15em]">
          {s.brand.title}
        </h2>
        <p className="mt-5 whitespace-pre-line text-sm leading-7 text-muted md:text-base">
          {s.brand.text}
        </p>
      </div>
    </section>
  );
}