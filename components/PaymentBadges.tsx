// Official logo file thakle public/payment/bkash.svg, nagad.svg, cod.svg e rekhe
// USE_LOGO_FILES = true koro.
const USE_LOGO_FILES = false;

const BADGES = [
  { id: "bkash", label: "bKash", dot: "#E2136E", logo: "/payment/bkash.svg" },
  { id: "nagad", label: "Nagad", dot: "#F26522", logo: "/payment/nagad.svg" },
  { id: "cod", label: "Cash on Delivery", dot: "#0a0a0a", logo: "/payment/cod.svg" },
];

export default function PaymentBadges({
  label,
  className = "",
}: {
  label?: string;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {label && (
        <span className="mr-1 text-[10px] uppercase tracking-[0.2em] text-muted">
          {label}
        </span>
      )}
      {BADGES.map((b) =>
        USE_LOGO_FILES ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={b.id}
            src={b.logo}
            alt={b.label}
            className="h-6 w-auto border border-line bg-white px-1.5 py-0.5"
          />
        ) : (
          <span
            key={b.id}
            className="inline-flex items-center gap-1.5 border border-line bg-white px-2 py-1 text-[10px] uppercase tracking-[0.12em]"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: b.dot }}
            />
            {b.label}
          </span>
        )
      )}
    </div>
  );
}