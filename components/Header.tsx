import Link from "next/link";
import Image from "next/image";

const iconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function SearchIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 20s-7-4.4-9-9.2C1.6 7.3 3.8 4 7 4c2 0 3.4 1 5 3 1.6-2 3-3 5-3 3.2 0 5.4 3.3 4 6.8C19 15.6 12 20 12 20z" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 8h14l-1 12H6L5 8z" />
      <path d="M9 8V6a3 3 0 016 0v2" />
    </svg>
  );
}

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
];

export default function Header() {
  return (
    <header className="border-b border-line bg-background">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 py-4 md:px-8">
        {/* Left: menu (desktop) */}
        <nav className="hidden items-center gap-7 text-sm uppercase tracking-wider md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:opacity-60"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="md:hidden" />

        {/* Center: logo */}
        <Link href="/" className="flex items-center gap-2" aria-label="SENZAC home">
          <Image
            src="/logo/icon-black.svg"
            alt=""
            width={34}
            height={34}
            priority
          />
          <span className="font-brand text-3xl font-semibold uppercase tracking-[0.18em]">
            SENZAC
          </span>
        </Link>

        {/* Right: icons */}
        <div className="flex items-center justify-end gap-4 md:gap-5">
          <Link href="/search" aria-label="Search" className="hover:opacity-60">
            <SearchIcon />
          </Link>
          <Link href="/account" aria-label="Account" className="hover:opacity-60">
            <UserIcon />
          </Link>
          <Link href="/wishlist" aria-label="Wishlist" className="hover:opacity-60">
            <HeartIcon />
          </Link>
          <Link href="/cart" aria-label="Shopping bag" className="hover:opacity-60">
            <BagIcon />
          </Link>
        </div>
      </div>

      {/* Mobile menu row */}
      <nav className="flex justify-center gap-7 border-t border-line py-2 text-xs uppercase tracking-wider md:hidden">
        {navLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}