import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboard() {
  await connection();

  const supabase = await createClient();

  const [products, collections, coupons] = await Promise.all([
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("is_archived", false),
    supabase.from("collections").select("id", { count: "exact", head: true }),
    supabase
      .from("coupons")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
  ]);

  const cards = [
    { label: "Products", value: products.count ?? 0, href: "/admin/products" },
    {
      label: "Collections",
      value: collections.count ?? 0,
      href: "/admin/collections",
    },
    {
      label: "Active coupons",
      value: coupons.count ?? 0,
      href: "/admin/coupons",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2 mb-8 text-sm text-muted">
        Sales, orders ar stock-er report order system banar por ekhane
        ashbe.
      </p>

      <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="border border-line bg-white p-5 hover:border-foreground"
          >
            <p className="text-3xl font-semibold">{c.value}</p>
            <p className="mt-1 text-sm text-muted">{c.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}