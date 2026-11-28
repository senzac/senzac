"use client";

import "./header.css";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import CartLink from "@/components/CartLink";
import MobileMenu from "@/components/MobileMenu";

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

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    const id = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="sticky top-0 z-40 h-14 md:h-16">
      <header
        className="site-header h-full"
        data-scrolled={scrolled ? "true" : "false"}
      >
        <span className="hb-solid" aria-hidden />
        <span className="hb-grad" aria-hidden />

        <div className="hb-content mx-auto grid h-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-3 md:px-8">
          {/* Left */}
          <div>
            <nav className="hidden items-center gap-8 text-[12px] uppercase tracking-[0.18em] md:flex">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} className="link-underline">
                  {link.label}
                </Link>
              ))}
            </nav>
            <MobileMenu />
          </div>

          {/* Center: logo */}
          <Link
            href="/"
            className="flex items-center gap-1.5 transition-opacity hover:opacity-70 md:gap-2"
            aria-label="SENZAC home"
          >
            <Image
              src="/logo/icon-black.svg"
              alt=""
              width={30}
              height={30}
              priority
              className="logo-dark h-6 w-6 md:h-[30px] md:w-[30px]"
            />
            <Image
              src="/logo/icon-white.svg"
              alt=""
              width={30}
              height={30}
              priority
              className="logo-light h-6 w-6 md:h-[30px] md:w-[30px]"
            />
            <span className="font-brand text-2xl font-semibold uppercase tracking-[0.12em] md:text-[28px] md:tracking-[0.2em]">
              SENZAC
            </span>
          </Link>

          {/* Right */}
          <div className="flex items-center justify-end gap-3 md:gap-5">
            <Link
              href="/search"
              aria-label="Search"
              className="transition-opacity hover:opacity-60"
            >
              <SearchIcon />
            </Link>
            <Link
              href="/account"
              aria-label="Account"
              className="hidden transition-opacity hover:opacity-60 md:block"
            >
              <UserIcon />
            </Link>
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="hidden transition-opacity hover:opacity-60 md:block"
            >
              <HeartIcon />
            </Link>
            <CartLink />
          </div>
        </div>
      </header>
    </div>
  );
}