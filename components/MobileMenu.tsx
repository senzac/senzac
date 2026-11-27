"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import PaymentBadges from "@/components/PaymentBadges";

const links = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
  { href: "/track-order", label: "Track Order" },
  { href: "/account", label: "My Account" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex h-10 w-10 items-center justify-center"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M4 8h16M4 16h10" />
        </svg>
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex text-foreground">
            <div className="slide-in-left flex h-full w-[86%] max-w-sm flex-col overflow-y-auto bg-background">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="font-brand text-2xl font-semibold uppercase tracking-[0.15em]">
                  SENZAC
                </span>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setOpen(false)}
                  className="flex h-10 w-10 items-center justify-center"
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>

              <nav className="flex flex-1 flex-col px-4 py-2">
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="border-b border-line py-4 text-sm uppercase tracking-[0.18em]"
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>

              <div className="border-t border-line px-4 py-5">
                <PaymentBadges label="We accept" size="sm" />
              </div>
            </div>

            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="fade-in flex-1 bg-black/45"
            />
          </div>,
          document.body
        )}
    </div>
  );
}