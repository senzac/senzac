import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

type SP = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 25;

type Row = {
  out_phone: string;
  out_name: string;
  out_email: string | null;
  out_orders: number;
  out_spent: number;
  out_last_order: string;
  out_registered: boolean;
  out_total: number;
};

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
  });
}

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  await connection();

  const sp = await searchParams;
  const q = first(sp.q).replace(/[^A-Za-z0-9 @.+\-]/g, "").trim().slice(0, 60);
  const page = Math.max(1, Math.floor(Number(first(sp.page)) || 1));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_customer_list", {
    p_q: q,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });

  if (error) {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Customers</h1>
        <p className="text-sm text-red-600">
          Could not load. Check that the migration 011 SQL has been run.
        </p>
        <p className="mt-2 text-xs text-muted">{error.message}</p>
      </div>
    );
  }

  const rows = (data ?? []) as Row[];
  const total = rows[0] ? Number(rows[0].out_total) : 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageHref(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    params.set("page", String(p));
    return `/admin/customers?${params.toString()}`;
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Customers</h1>
      <p className="mb-6 text-sm text-muted">
        People who have placed orders (grouped by phone number). &quot;Registered&quot; means
        they ordered while logged in to an account.
      </p>

      <form method="get" className="mb-6 flex gap-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="Phone, name or email"
          className="w-72 border border-line bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="bg-foreground px-5 py-2 text-sm uppercase tracking-wider text-background"
        >
          Search
        </button>
        <Link
          href="/admin/customers"
          className="border border-line px-5 py-2 text-sm uppercase tracking-wider"
        >
          Clear
        </Link>
      </form>

      <p className="mb-3 text-sm text-muted">{total} customer</p>

      {rows.length === 0 ? (
        <p className="text-sm text-muted">No customers found.</p>
      ) : (
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Orders</th>
                <th className="p-3">Total spent</th>
                <th className="p-3">Last order</th>
                <th className="p-3">Type</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.out_phone} className="border-b border-line last:border-0">
                  <td className="p-3">
                    <p className="font-medium">{r.out_name}</p>
                    <p className="text-xs text-muted">
                      {r.out_phone}
                      {r.out_email ? ` - ${r.out_email}` : ""}
                    </p>
                  </td>
                  <td className="p-3">{r.out_orders}</td>
                  <td className="p-3">
                    Tk {Number(r.out_spent).toLocaleString("en-US")}
                  </td>
                  <td className="p-3 text-xs">{fmt(r.out_last_order)}</td>
                  <td className="p-3 text-xs">
                    {r.out_registered ? "Registered" : "Guest"}
                  </td>
                  <td className="p-3 text-right">
                    <Link
                      href={`/admin/customers/${r.out_phone}`}
                      className="underline hover:opacity-60"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="mt-4 flex items-center gap-4 text-sm">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="underline">
              &larr; Previous
            </Link>
          )}
          <span className="text-muted">
            Page {page} / {pages}
          </span>
          {page < pages && (
            <Link href={pageHref(page + 1)} className="underline">
              Next &rarr;
            </Link>
          )}
        </div>
      )}
    </div>
  );
}