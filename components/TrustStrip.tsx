import { TRUST_ITEMS } from "@/lib/site-content";
import Reveal from "@/components/Reveal";

const iconProps = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Icon({ id }: { id: string }) {
  if (id === "cod") {
    return (
      <svg {...iconProps}>
        <rect x="2" y="6" width="20" height="12" rx="1" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    );
  }
  if (id === "wallet") {
    return (
      <svg {...iconProps}>
        <path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
        <path d="M3 7l2-3h12v3" />
        <circle cx="16.5" cy="13.5" r="1" />
      </svg>
    );
  }
  if (id === "delivery") {
    return (
      <svg {...iconProps}>
        <path d="M2 6h11v10H2zM13 9h4l3 3v4h-7" />
        <circle cx="6.5" cy="17.5" r="1.5" />
        <circle cx="16.5" cy="17.5" r="1.5" />
      </svg>
    );
  }
  return (
    <svg {...iconProps}>
      <path d="M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export default function TrustStrip() {
  return (
    <section className="border-b border-line bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-8 md:grid-cols-4 md:px-8 md:py-10">
        {TRUST_ITEMS.map((t, i) => (
          <Reveal key={t.id} delay={i * 80}>
            <div className="flex flex-col items-center gap-2 text-center md:flex-row md:items-start md:gap-4 md:text-left">
              <span className="text-foreground">
                <Icon id={t.id} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em]">
                  {t.title}
                </p>
                <p className="mt-1 text-xs text-muted">{t.text}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}