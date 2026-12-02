"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { adminLogout } from "../login/actions";

type Group = { title: string; links: { href: string; label: string }[] };

const ADMIN_GROUPS: Group[] = [
  { title: "Overview", links: [{ href: "/admin", label: "Dashboard" }] },
  {
    title: "Sales",
    links: [
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/coupons", label: "Coupons" },
      { href: "/admin/bundles", label: "Bundles" },
      { href: "/admin/shipping", label: "Shipping" },
      { href: "/admin/payment", label: "Payment" },
      { href: "/admin/courier", label: "Courier" },
    ],
  },
  {
    title: "Customers",
    links: [
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/messages", label: "Messages" },
      { href: "/admin/reviews", label: "Reviews" },
    ],
  },
  {
    title: "Catalog",
    links: [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/inventory", label: "Inventory" },
      { href: "/admin/collections", label: "Collections" },
      { href: "/admin/size-charts", label: "Size Charts" },
    ],
  },
  {
    title: "Website",
    links: [
      { href: "/admin/homepage", label: "Homepage layout" },
      { href: "/admin/banners", label: "Banners" },
      { href: "/admin/marketing", label: "Ads & Tracking" },
      { href: "/admin/settings", label: "Settings" },
      { href: "/admin/staff", label: "Staff accounts" },
    ],
  },
];

const STAFF_GROUPS: Group[] = [
  { title: "Sales", links: [{ href: "/admin/orders", label: "Orders" }] },
  {
    title: "Customers",
    links: [
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/messages", label: "Messages" },
    ],
  },
  { title: "Catalog", links: [{ href: "/admin/inventory", label: "Inventory" }] },
];

const STAFF_ALLOWED = [
  "/admin/orders",
  "/admin/customers",
  "/admin/messages",
  "/admin/inventory",
];

export default function AdminNav({
  email,
  role,
  unreadMessages,
  pendingReviews,
}: {
  email: string;
  role: string;
  unreadMessages: number;
  pendingReviews: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const isStaff = role === "staff";
  const groups = isStaff ? STAFF_GROUPS : ADMIN_GROUPS;

  // Staff onno page-e dhukle Orders-e pathiye dao
  useEffect(() => {
    if (
      isStaff &&
      !STAFF_ALLOWED.some((p) => pathname === p || pathname.startsWith(p + "/"))
    ) {
      router.replace("/admin/orders");
    }
  }, [isStaff, pathname, router]);

  const badges: Record<string, number> = {
    "/admin/messages": unreadMessages,
    "/admin/reviews": pendingReviews,
  };

  function isActive(href: string) {
    return href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(href + "/");
  }

  const items = (
    <nav className="space-y-5 text-sm">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
            {g.title}
          </p>
          <div className="space-y-0.5">
            {g.links.map((l) => {
              const active = isActive(l.href);
              const n = badges[l.href] ?? 0;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded px-3 py-1.5 transition-colors hover:bg-background ${
                    active
                      ? "bg-foreground font-medium text-background hover:bg-foreground"
                      : ""
                  }`}
                >
                  {l.label}
                  {n > 0 && (
                    <span
                      className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold ${
                        active
                          ? "bg-background text-foreground"
                          : "bg-foreground text-background"
                      }`}
                    >
                      {n}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const account = (
    <div className="mt-6">
      <p className="truncate text-xs text-muted">{email}</p>
      <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-muted">
        {isStaff ? "Staff" : "Admin"}
      </p>
      <div className="flex gap-2">
        <Link
          href="/"
          target="_blank"
          className="flex-1 border border-line px-3 py-2 text-center text-xs uppercase tracking-wider hover:bg-background"
        >
          View site
        </Link>
        <form action={adminLogout} className="flex-1">
          <button
            type="submit"
            className="w-full border border-line px-3 py-2 text-xs uppercase tracking-wider hover:bg-background"
          >
            Log out
          </button>
        </form>
      </div>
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
              {isStaff ? "Staff" : "Admin"}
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
            {!open && unreadMessages + pendingReviews > 0 && (
              <span className="ml-2 rounded-full bg-foreground px-1.5 text-[10px] text-background">
                {unreadMessages + pendingReviews}
              </span>
            )}
          </button>
        </div>
        {open && (
          <div className="border-t border-line px-4 pb-4 pt-4">
            {items}
            {account}
          </div>
        )}
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-line bg-white p-5 md:flex">
        <div className="mb-8 flex items-center gap-2">
          <Image src="/logo/icon-black.svg" alt="" width={28} height={28} />
          <span className="font-brand text-xl font-semibold uppercase tracking-[0.15em]">
            {isStaff ? "Staff" : "Admin"}
          </span>
        </div>
        <div className="flex-1">{items}</div>
        {account}
      </aside>
    </>
  );
}