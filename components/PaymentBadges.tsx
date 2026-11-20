// Official logo file thakle public/payment/bkash.svg, nagad.svg, cod.svg e rekhe
// USE_LOGO_FILES = true koro.
const USE_LOGO_FILES = false;

const BADGES = [
  { id: "bkash", label: "bKash", bg: "#E2136E", logo: "/payment/bkash.svg" },
  {
    id: "nagad",
    label: "Nagad",
    bg: "linear-gradient(135deg, #F58220, #ED1C24)",
    logo: "/payment/nagad.svg",
  },
  { id: "cod", label: "Cash on Delivery", bg: "#0a0a0a", logo: "/payment/cod.svg" },
];

function CashIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="2" y="6" width="20" height="12" rx="1" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  );
}

export default function PaymentBadges({
  label,
  className = "",
  size = "md",
}: {
  label?: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const pad = size === "sm" ? "px-2 py-1 text-[10px]" : "px-3 py-1.5 text-[11px]";

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {label && (
        <span className="mr-1 text-[11px] uppercase tracking-[0.18em] text-muted">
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
            className="h-7 w-auto border border-line bg-white px-2 py-1"
          />
        ) : (
          <span
            key={b.id}
            className={`inline-flex items-center gap-1.5 font-bold tracking-wide text-white ${pad}`}
            style={{ background: b.bg }}
          >
            {b.id === "cod" && <CashIcon />}
            {b.label}
          </span>
        )
      )}
    </div>
  );
}