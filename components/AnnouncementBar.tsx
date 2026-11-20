import { ANNOUNCEMENTS } from "@/lib/site-content";

export default function AnnouncementBar() {
  const items = [...ANNOUNCEMENTS, ...ANNOUNCEMENTS];

  return (
    <div className="marquee overflow-hidden bg-foreground text-background">
      <div className="marquee-track py-2 text-[10px] uppercase tracking-[0.22em] md:text-[11px]">
        {items.map((t, i) => (
          <span
            key={i}
            className="mx-6 flex items-center gap-6 whitespace-nowrap md:mx-8 md:gap-8"
          >
            {t}
            <span aria-hidden className="opacity-40">
              /
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}