import Image from "next/image";

export default function BrandStory() {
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
          The SENZAC Story
        </h2>
        <p className="mt-5 text-sm leading-7 text-muted md:text-base">
          SENZAC is a streetwear T-shirt brand from Bangladesh. We keep things
          simple: clean design, premium feel, and T-shirts made to wear every
          day.
        </p>
      </div>
    </section>
  );
}