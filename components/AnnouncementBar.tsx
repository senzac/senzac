import { ANNOUNCEMENTS } from "@/lib/site-content";

export default function AnnouncementBar() {
  const items = [...ANNOUNCEMENTS, ...ANNOUNCEMENTS];

  return (
    <div className="marquee overflow-hidden border-b border-line bg-background text-foreground">
      <div className="marquee-track py-1.5 text-[10px] uppercase tracking-[0.22em]">
        {items.map((t, i) => (
          <span
            key={i}
            className="mx-6 flex items-center gap-6 whitespace-nowrap md:mx-8 md:gap-8"
          >
            {t}
            <span aria-hidden className="opacity-30">
              /
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}