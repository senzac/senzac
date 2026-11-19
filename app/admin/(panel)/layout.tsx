import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { adminLogout } from "../login/actions";

export const metadata: Metadata = {
  title: "SENZAC Admin",
  robots: { index: false, follow: false },
};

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

async function AdminShell({ children }: { children: React.ReactNode }) {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/admin/login");

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 shrink-0 flex-col border-r border-line bg-white p-5">
        <div className="mb-8 flex items-center gap-2">
          <Image src="/logo/icon-black.svg" alt="" width={28} height={28} />
          <span className="font-brand text-xl font-semibold uppercase tracking-[0.15em]">
            Admin
          </span>
        </div>
        <nav className="flex-1 space-y-1 text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="block rounded px-3 py-2 hover:bg-background"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="mb-3 truncate text-xs text-muted">{user.email}</p>
        <form action={adminLogout}>
          <button
            type="submit"
            className="w-full border border-line px-3 py-2 text-sm hover:bg-background"
          >
            Log out
          </button>
        </form>
      </aside>

      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={<div className="p-10 text-sm text-muted">Loading...</div>}
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}