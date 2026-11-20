import Link from "next/link";
import Reveal from "@/components/Reveal";

export default function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel = "View all",
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <Reveal>
      <div className="mb-6 flex items-end justify-between gap-4 md:mb-10">
        <div>
          {eyebrow && (
            <p className="mb-2 text-[11px] uppercase tracking-[0.3em] text-muted">
              {eyebrow}
            </p>
          )}
          <h2 className="font-brand text-3xl font-semibold uppercase leading-none tracking-[0.1em] md:text-5xl">
            {title}
          </h2>
        </div>
        {href && (
          <Link
            href={href}
            className="link-underline shrink-0 pb-1 text-xs uppercase tracking-[0.2em]"
          >
            {linkLabel} &rarr;
          </Link>
        )}
      </div>
    </Reveal>
  );
}