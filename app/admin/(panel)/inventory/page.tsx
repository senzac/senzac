import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import InventoryTable, { type InventoryRow } from "./InventoryTable";

type SP = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

type Joined = { name: string; is_archived: boolean };

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  await connection();

  const sp = await searchParams;
  const q = first(sp.q).replace(/[^A-Za-z0-9 _\-]/g, "").trim().toLowerCase().slice(0, 40);
  const f = first(sp.filter);
  const filter = f === "low" || f === "out" ? f : "all";

  const supabase = await createClient();
  const { data } = await supabase
    .from("product_variants")
    .select(
      "id, product_id, sku, size, color, stock, is_active, products(name, is_archived)"
    )
    .order("stock", { ascending: true })
    .limit(1000);

  const all: InventoryRow[] = [];
  for (const v of data ?? []) {
    const raw = v.products as unknown as Joined | Joined[] | null;
    const p = Array.isArray(raw) ? raw[0] : raw;
    if (!p || p.is_archived) continue;
    all.push({
      id: v.id as string,
      productId: v.product_id as string,
      productName: p.name,
      sku: v.sku as string,
      size: v.size as string,
      color: v.color as string,
      stock: Number(v.stock),
      isActive: v.is_active as boolean,
    });
  }

  const counts = {
    all: all.length,
    low: all.filter((r) => r.stock >= 1 && r.stock <= 5).length,
    out: all.filter((r) => r.stock === 0).length,
  };

  const rows = all
    .filter((r) => {
      if (filter === "low" && !(r.stock >= 1 && r.stock <= 5)) return false;
      if (filter === "out" && r.stock !== 0) return false;
      if (q) {
        const hay = `${r.productName} ${r.sku} ${r.color} ${r.size}`.toLowerCase();
        return q.split(" ").every((t) => hay.includes(t));
      }
      return true;
    })
    .sort(
      (a, b) =>
        a.stock - b.stock || a.productName.localeCompare(b.productName)
    )
    .slice(0, 300);

  const tabs = [
    { id: "all", label: `All (${counts.all})` },
    { id: "low", label: `Low stock (${counts.low})` },
    { id: "out", label: `Out of stock (${counts.out})` },
  ];

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Inventory</h1>
      <p className="mb-6 text-sm text-muted">
        Stock per variant. When you raise stock from 0 and click Save, customers who requested &quot;Notify
        me&quot; will receive an email.
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/admin/inventory?filter=${t.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`border px-4 py-1.5 text-sm ${
              t.id === filter
                ? "border-foreground bg-foreground text-background"
                : "border-line"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <form method="get" className="mb-6 flex gap-3">
        <input type="hidden" name="filter" value={filter} />
        <input
          name="q"
          defaultValue={q}
          placeholder="Product, SKU, color, size"
          className="w-72 border border-line bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="bg-foreground px-5 py-2 text-sm uppercase tracking-wider text-background"
        >
          Search
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="text-sm text-muted">No variants found.</p>
      ) : (
        <InventoryTable rows={rows} />
      )}
    </div>
  );
}