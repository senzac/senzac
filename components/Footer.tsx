import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import { getSiteSettings } from "@/lib/site-data";
import PaymentBadges from "@/components/PaymentBadges";

const shopLinks = [
  { href: "/shop", label: "Shop all" },
  { href: "/collections", label: "Collections" },
  { href: "/account", label: "My account" },
  { href: "/wishlist", label: "Wishlist" },
];

const infoLinks = [
  { href: "/about", label: "About SENZAC" },
  { href: "/contact", label: "Contact" },
  { href: "/track-order", label: "Track order" },
];

const policyLinks = [
  { href: "/policies/shipping", label: "Shipping Policy" },
  { href: "/policies/returns", label: "Return and Refund Policy" },
  { href: "/policies/privacy", label: "Privacy Policy" },
  { href: "/policies/terms", label: "Terms and Conditions" },
];

const iconProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function SocialIcon({ name }: { name: string }) {
  switch (name) {
    case "Instagram":
      return (
        <svg {...iconProps}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" />
        </svg>
      );
    case "Facebook":
      return (
        <svg {...iconProps}>
          <path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" />
        </svg>
      );
    case "YouTube":
      return (
        <svg {...iconProps}>
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
          <path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg {...iconProps}>
          <path d="M15 3a5 5 0 004 4v3a8 8 0 01-4-1.2V15a6 6 0 11-6-6c.3 0 .7 0 1 .1v3.2a3 3 0 103 2.9V3h2z" />
        </svg>
      );
  }
}

function Column({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em]">
        {title}
      </h3>
      <ul className="space-y-2.5 text-[13px] text-foreground">{children}</ul>
    </div>
  );
}

export default async function Footer() {
  await connection();
  const s = await getSiteSettings();

  const socials = [
    { label: "Instagram", href: s.social.instagram },
    { label: "Facebook", href: s.social.facebook },
    { label: "TikTok", href: s.social.tiktok },
    { label: "YouTube", href: s.social.youtube },
  ].filter((x) => x.href);

  return (
    <footer className="mt-12 border-t border-line bg-white md:mt-24">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 md:grid-cols-[1.6fr_1fr_1fr_1fr] md:gap-10 md:px-8 md:py-16">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2">
            <Image src="/logo/icon-black.svg" alt="" width={28} height={28} />
            <span className="font-brand text-2xl font-semibold uppercase tracking-[0.18em]">
              SENZAC
            </span>
          </div>
          <p className="mt-4 max-w-xs text-[13px] text-muted">
            Premium streetwear T-shirts from Bangladesh.
          </p>
          {(s.contact.phone || s.contact.email) && (
            <p className="mt-4 text-[13px]">
              {s.contact.phone}
              {s.contact.phone && s.contact.email && <br />}
              {s.contact.email}
            </p>
          )}
          {socials.length > 0 && (
            <div className="mt-6 flex items-center gap-5">
              {socials.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={l.label}
                  className="transition-opacity hover:opacity-50"
                >
                  <SocialIcon name={l.label} />
                </a>
              ))}
            </div>
          )}
        </div>

        <Column title="Shop">
          {shopLinks.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className="link-underline">
                {l.label}
              </Link>
            </li>
          ))}
        </Column>

        <Column title="Company">
          {infoLinks.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className="link-underline">
                {l.label}
              </Link>
            </li>
          ))}
        </Column>

        <Column title="Legal">
          {policyLinks.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className="link-underline">
                {l.label}
              </Link>
            </li>
          ))}
        </Column>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 md:flex-row md:items-center md:justify-between md:px-8">
          <span className="text-[11px] text-muted">
            &copy; 2026 SENZAC. All rights reserved.
          </span>
          <div className="flex flex-wrap items-center justify-between gap-5 md:justify-end md:gap-8">
            <PaymentBadges label="We accept" size="sm" />
            <a
              href="#top"
              className="link-underline text-[11px] uppercase tracking-[0.2em]"
            >
              Back to top
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}