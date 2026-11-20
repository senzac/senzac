import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import { getSiteSettings } from "@/lib/site-data";

const infoLinks = [
  { href: "/about", label: "About SENZAC" },
  { href: "/contact", label: "Contact" },
  { href: "/track-order", label: "Track Order" },
];

const policyLinks = [
  { href: "/policies/shipping", label: "Shipping Policy" },
  { href: "/policies/returns", label: "Return and Refund Policy" },
  { href: "/policies/privacy", label: "Privacy Policy" },
  { href: "/policies/terms", label: "Terms and Conditions" },
];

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
    <footer className="mt-12 border-t border-line bg-background md:mt-20">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-10 md:grid-cols-4 md:gap-10 md:px-8 md:py-12">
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
            <p className="mt-3 text-sm text-muted">
              {s.contact.phone}
              {s.contact.phone && s.contact.email && <br />}
              {s.contact.email}
            </p>
          )}
        </div>

        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest">
            Company
          </h3>
          <ul className="space-y-3 text-sm text-muted">
            {infoLinks.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest">
            Policies
          </h3>
          <ul className="space-y-3 text-sm text-muted">
            {policyLinks.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {socials.length > 0 && (
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest">
              Follow Us
            </h3>
            <ul className="space-y-3 text-sm text-muted">
              {socials.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-foreground"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-line py-5 text-center text-xs text-muted">
        &copy; 2026 SENZAC. All rights reserved.
      </div>
    </footer>
  );
}