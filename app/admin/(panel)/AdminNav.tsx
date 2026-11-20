"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { adminLogout } from "../login/actions";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/banners", label: "Banners" },
  { href: "/admin/size-charts", label: "Size Charts" },
  { href: "/admin/bundles", label: "Bundles" },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/shipping", label: "Shipping" },
  { href: "/admin/payment", label: "Payment" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function isActive(href: string) {
    return href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(href + "/");
  }

  const items = (
    <nav className="space-y-1 text-sm">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          onClick={() => setOpen(false)}
          className={`block rounded px-3 py-2 hover:bg-background ${
            isActive(l.href) ? "bg-background font-semibold" : ""
          }`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );

  const account = (
    <div className="mt-4">
      <p className="mb-3 truncate text-xs text-muted">{email}</p>
      <form action={adminLogout}>
        <button
          type="submit"
          className="w-full border border-line px-3 py-2 text-sm hover:bg-background"
        >
          Log out
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="border-b border-line bg-white md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Image src="/logo/icon-black.svg" alt="" width={24} height={24} />
            <span className="font-brand text-xl font-semibold uppercase tracking-[0.15em]">
              Admin
            </span>
          </div>
          <button
            type="button"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="border border-line px-3 py-1.5 text-sm"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
        {open && (
          <div className="border-t border-line px-4 pb-4 pt-2">
            {items}
            {account}
          </div>
        )}
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden w-56 shrink-0 flex-col border-r border-line bg-white p-5 md:flex">
        <div className="mb-8 flex items-center gap-2">
          <Image src="/logo/icon-black.svg" alt="" width={28} height={28} />
          <span className="font-brand text-xl font-semibold uppercase tracking-[0.15em]">
            Admin
          </span>
        </div>
        <div className="flex-1">{items}</div>
        {account}
      </aside>
    </>
  );
}