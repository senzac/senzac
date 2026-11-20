import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import { getSiteSettings } from "@/lib/site-data";
import PaymentBadges from "@/components/PaymentBadges";

const infoLinks = [
  { href: "/about", label: "About SENZAC" },
  { href: "/contact", label: "Contact" },
  { href: "/track-order", label: "Track Order" },
];

const shopLinks = [
  { href: "/shop", label: "Shop all" },
  { href: "/collections", label: "Collections" },
  { href: "/account", label: "My account" },
  { href: "/wishlist", label: "Wishlist" },
];

const policyLinks = [
  { href: "/policies/shipping", label: "Shipping Policy" },
  { href: "/policies/returns", label: "Return and Refund Policy" },
  { href: "/policies/privacy", label: "Privacy Policy" },
  { href: "/policies/terms", label: "Terms and Conditions" },
];

function Column({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-5 text-[11px] font-semibold uppercase tracking-[0.25em]">
        {title}
      </h3>
      <ul className="space-y-3 text-sm text-muted">{children}</ul>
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
    <footer className="mt-12 border-t border-line bg-white md:mt-20">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 md:grid-cols-5 md:gap-10 md:px-8 md:py-16">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2">
            <Image src="/logo/icon-black.svg" alt="" width={30} height={30} />
            <span className="font-brand text-2xl font-semibold uppercase tracking-[0.18em]">
              SENZAC
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm text-muted">
            Premium streetwear T-shirts from Bangladesh.
          </p>
          {(s.contact.phone || s.contact.email) && (
            <p className="mt-4 text-sm text-muted">
              {s.contact.phone}
              {s.contact.phone && s.contact.email && <br />}
              {s.contact.email}
            </p>
          )}
        </div>

        <Column title="Shop">
          {shopLinks.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className="transition-colors hover:text-foreground">
                {l.label}
              </Link>
            </li>
          ))}
        </Column>

        <Column title="Company">
          {infoLinks.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className="transition-colors hover:text-foreground">
                {l.label}
              </Link>
            </li>
          ))}
        </Column>

        <Column title="Policies">
          {policyLinks.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className="transition-colors hover:text-foreground">
                {l.label}
              </Link>
            </li>
          ))}
        </Column>

        {socials.length > 0 && (
          <Column title="Follow us">
            {socials.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-foreground"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </Column>
        )}
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 py-6 md:flex-row md:items-center md:px-8">
          <PaymentBadges label="We accept" size="sm" />
          <div className="flex w-full items-center justify-between gap-6 text-xs text-muted md:w-auto">
            <span>&copy; 2026 SENZAC. All rights reserved.</span>
            <a href="#top" className="link-underline uppercase tracking-[0.2em]">
              Back to top
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}