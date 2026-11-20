import Image from "next/image";
import { connection } from "next/server";
import { getSiteSettings } from "@/lib/site-data";
import Reveal from "@/components/Reveal";

export default async function BrandStory() {
  await connection();
  const s = await getSiteSettings();

  return (
    <section className="bg-foreground text-background">
      <div className="mx-auto max-w-4xl px-4 py-16 text-center md:px-8 md:py-28">
        <Reveal>
          <Image
            src="/logo/icon-white.svg"
            alt=""
            width={64}
            height={64}
            className="mx-auto"
          />
          <h2 className="mt-8 font-brand text-4xl font-semibold uppercase leading-none tracking-[0.1em] md:text-7xl">
            {s.brand.title}
          </h2>
          <p className="mx-auto mt-8 max-w-2xl whitespace-pre-line text-sm leading-7 opacity-75 md:text-base md:leading-8">
            {s.brand.text}
          </p>
        </Reveal>
      </div>
    </section>
  );
}