import Link from "next/link";
import Image from "next/image";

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

const socialLinks = [
  { href: "#", label: "Instagram" },
  { href: "#", label: "Facebook" },
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-background">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-4 md:px-8">
        <div>
          <div className="flex items-center gap-2">
            <Image src="/logo/icon-black.svg" alt="" width={30} height={30} />
            <span className="font-brand text-2xl font-semibold uppercase tracking-[0.18em]">
              SENZAC
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm text-muted">
            Premium streetwear T-shirts from Bangladesh.
          </p>
        </div>

        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest">
            Company
          </h3>
          <ul className="space-y-2 text-sm text-muted">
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
          <ul className="space-y-2 text-sm text-muted">
            {policyLinks.map((l) => (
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
            Follow Us
          </h3>
          <ul className="space-y-2 text-sm text-muted">
            {socialLinks.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="hover:text-foreground">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-line py-5 text-center text-xs text-muted">
        &copy; 2026 SENZAC. All rights reserved.
      </div>
    </footer>
  );
}