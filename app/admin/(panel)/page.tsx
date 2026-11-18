import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  STATUS_LABELS,
  PAYMENT_LABELS,
  METHOD_LABELS,
} from "@/lib/order-status";

type SP = Promise<Record<string, string | string[] | undefined>>;
type Period = "daily" | "weekly" | "monthly";

type Totals = { sales: number; orders: number };

type Stats = {
  today: Totals;
  last7: Totals;
  last30: Totals;
  all: Totals;
  collected: number;
  pending_collection: number;
  by_status: Record<string, number>;
  by_method: { method: string; orders: number; sales: number }[];
  top_products: { name: string; units: number; revenue: number }[];
  top_districts: { district: string; orders: number; sales: number }[];
  top_coupons: { code: string; orders: number; discount: number }[];
  customers: number;
  unique_phones: number;
  pending_verification: number;
  new_orders: number;
  low_stock: number;
  low_stock_items: {
    id: string;
    name: string;
    size: string;
    color: string;
    sku: string;
    stock: number;
  }[];
};

type SeriesRow = { out_period: string; out_orders: number; out_sales: number };

const PERIODS: { id: Period; label: string }[] = [
  { id: "daily", label: "Daily (30 days)" },
  { id: "weekly", label: "Weekly (12 weeks)" },
  { id: "monthly", label: "Monthly (12 months)" },
];

function tk(n: number) {
  return (
    "Tk " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })
  );
}

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function periodLabel(date: string, period: Period) {
  const d = new Date(date + "T00:00:00Z");
  if (period === "monthly") {
    return d.toLocaleDateString("en-GB", {
      timeZone: "UTC",
      month: "short",
      year: "numeric",
    });
  }
  const base = d.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
  return period === "weekly" ? `Week of ${base}` : base;
}

function Card({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="border border-line bg-white p-5">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border border-line bg-white p-5">
      <h2 className="mb-4 text-sm font-medium uppercase tracking-wider">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: SP;
}) {
  await connection();

  const sp = await searchParams;
  const raw = Array.isArray(sp.period) ? sp.period[0] : sp.period;
  const period: Period =
    raw === "weekly" || raw === "monthly" ? raw : "daily";

  const supabase = await createClient();

  const [statsRes, seriesRes, recentRes] = await Promise.all([
    supabase.rpc("admin_dashboard_stats"),
    supabase.rpc("admin_sales_series", { p_period: period }),
    supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, total, status, payment_status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (statsRes.error || !statsRes.data) {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-red-600">
          Dashboard data load hoy ni. Migration 009 SQL Supabase-e run kora
          hoyeche kina dekho.
        </p>
        <p className="mt-2 text-xs text-muted">{statsRes.error?.message}</p>
      </div>
    );
  }

  const stats = statsRes.data as Stats;
  const series = ((seriesRes.data ?? []) as SeriesRow[]).map((r) => ({
    date: r.out_period,
    orders: Number(r.out_orders),
    sales: Number(r.out_sales),
  }));
  const recent = recentRes.data ?? [];

  const maxSales = Math.max(1, ...series.map((s) => s.sales));
  const periodTotal = series.reduce((sum, s) => sum + s.sales, 0);
  const periodOrders = series.reduce((sum, s) => sum + s.orders, 0);

  const statusEntries = Object.keys(STATUS_LABELS).map((k) => ({
    key: k,
    count: Number(stats.by_status[k] ?? 0),
  }));
  const maxStatus = Math.max(1, ...statusEntries.map((s) => s.count));

  const avgOrder =
    stats.all.orders > 0 ? stats.all.sales / stats.all.orders : 0;

  const alerts = [
    {
      show: stats.pending_verification > 0,
      text: `${stats.pending_verification} payment verification baki`,
      href: "/admin/orders?status=payment_verification",
    },
    {
      show: stats.new_orders > 0,
      text: `${stats.new_orders} notun order (COD) confirm korte baki`,
      href: "/admin/orders?status=order_placed",
    },
    {
      show: stats.low_stock > 0,
      text: `${stats.low_stock} variant-er stock kom (5 ba kom)`,
      href: "#low-stock",
    },
  ].filter((a) => a.show);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">
          Sales hishab: cancelled, rejected ar returned order bad diye.
          Shob somoy Bangladesh time.
        </p>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a) => (
            <Link
              key={a.text}
              href={a.href}
              className="block border border-foreground bg-white px-4 py-3 text-sm hover:bg-background"
            >
              {a.text} &rarr;
            </Link>
          ))}
        </div>
      )}

      {/* Sales */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          label="Today"
          value={tk(stats.today.sales)}
          sub={`${stats.today.orders} order`}
        />
        <Card
          label="Last 7 days"
          value={tk(stats.last7.sales)}
          sub={`${stats.last7.orders} order`}
        />
        <Card
          label="Last 30 days"
          value={tk(stats.last30.sales)}
          sub={`${stats.last30.orders} order`}
        />
        <Card
          label="All time"
          value={tk(stats.all.sales)}
          sub={`${stats.all.orders} order`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          label="Collected (paid)"
          value={tk(stats.collected)}
          sub="Payment verified ba COD delivered"
        />
        <Card
          label="Pending collection"
          value={tk(stats.pending_collection)}
          sub="Verification baki ba COD baki"
        />
        <Card
          label="Average order"
          value={tk(avgOrder)}
          sub="Shob somoyer gorpora"
        />
        <Card
          label="Customers"
          value={String(stats.unique_phones)}
          sub={`${stats.customers} registered account`}
        />
      </div>

      {/* Sales report */}
      <Panel title="Sales report">
        <div className="mb-4 flex flex-wrap gap-2">
          {PERIODS.map((p) => (
            <Link
              key={p.id}
              href={`/admin?period=${p.id}`}
              className={`border px-4 py-1.5 text-sm ${
                p.id === period
                  ? "border-foreground bg-foreground text-background"
                  : "border-line"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </div>

        <p className="mb-4 text-sm text-muted">
          Ei somoyer total: <span className="font-medium text-foreground">{tk(periodTotal)}</span>{" "}
          ({periodOrders} order)
        </p>

        <div className="flex h-44 items-end gap-1 border-b border-line">
          {series.map((s) => (
            <div
              key={s.date}
              className="group relative flex h-full flex-1 items-end"
            >
              <div
                className={`w-full ${s.sales > 0 ? "bg-foreground" : "bg-line"}`}
                style={{
                  height: `${Math.max(2, (s.sales / maxSales) * 100)}%`,
                }}
              />
              <div className="pointer-events-none absolute -top-12 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap border border-line bg-white px-2 py-1 text-xs group-hover:block">
                {periodLabel(s.date, period)}: {tk(s.sales)} ({s.orders})
              </div>
            </div>
          ))}
        </div>

        <details className="mt-4">
          <summary className="cursor-pointer text-sm underline">
            Table dekho
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="p-2">Period</th>
                  <th className="p-2">Orders</th>
                  <th className="p-2 text-right">Sales</th>
                </tr>
              </thead>
              <tbody>
                {[...series].reverse().map((s) => (
                  <tr key={s.date} className="border-b border-line last:border-0">
                    <td className="p-2">{periodLabel(s.date, period)}</td>
                    <td className="p-2">{s.orders}</td>
                    <td className="p-2 text-right">{tk(s.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Order status */}
        <Panel title="Orders by status">
          <ul className="space-y-2 text-sm">
            {statusEntries.map((s) => (
              <li key={s.key}>
                <Link
                  href={`/admin/orders?status=${s.key}`}
                  className="block hover:opacity-70"
                >
                  <div className="mb-1 flex justify-between">
                    <span>{STATUS_LABELS[s.key]}</span>
                    <span className="font-medium">{s.count}</span>
                  </div>
                  <div className="h-1.5 bg-line">
                    <div
                      className="h-1.5 bg-foreground"
                      style={{ width: `${(s.count / maxStatus) * 100}%` }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        {/* Payment methods */}
        <Panel title="Payment methods">
          {stats.by_method.length === 0 ? (
            <p className="text-sm text-muted">Ekhono kono order nei.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="p-2">Method</th>
                  <th className="p-2">Orders</th>
                  <th className="p-2 text-right">Sales</th>
                </tr>
              </thead>
              <tbody>
                {stats.by_method.map((m) => (
                  <tr key={m.method} className="border-b border-line last:border-0">
                    <td className="p-2">{METHOD_LABELS[m.method] ?? m.method}</td>
                    <td className="p-2">{m.orders}</td>
                    <td className="p-2 text-right">{tk(m.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        {/* Best sellers */}
        <Panel title="Best selling products">
          {stats.top_products.length === 0 ? (
            <p className="text-sm text-muted">Ekhono kono sale nei.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="p-2">Product</th>
                  <th className="p-2">Sold</th>
                  <th className="p-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {stats.top_products.map((p) => (
                  <tr key={p.name} className="border-b border-line last:border-0">
                    <td className="p-2">{p.name}</td>
                    <td className="p-2">{p.units}</td>
                    <td className="p-2 text-right">{tk(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        {/* Districts */}
        <Panel title="Top districts">
          {stats.top_districts.length === 0 ? (
            <p className="text-sm text-muted">Ekhono kono order nei.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="p-2">District</th>
                  <th className="p-2">Orders</th>
                  <th className="p-2 text-right">Sales</th>
                </tr>
              </thead>
              <tbody>
                {stats.top_districts.map((d) => (
                  <tr key={d.district} className="border-b border-line last:border-0">
                    <td className="p-2">{d.district}</td>
                    <td className="p-2">{d.orders}</td>
                    <td className="p-2 text-right">{tk(d.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        {/* Coupons */}
        <Panel title="Coupon usage">
          {stats.top_coupons.length === 0 ? (
            <p className="text-sm text-muted">Ekhono kono coupon use hoy ni.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="p-2">Code</th>
                  <th className="p-2">Orders</th>
                  <th className="p-2 text-right">Discount diyechi</th>
                </tr>
              </thead>
              <tbody>
                {stats.top_coupons.map((c) => (
                  <tr key={c.code} className="border-b border-line last:border-0">
                    <td className="p-2 font-medium">{c.code}</td>
                    <td className="p-2">{c.orders}</td>
                    <td className="p-2 text-right">{tk(c.discount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        {/* Low stock */}
        <div id="low-stock">
          <Panel title="Low stock (5 ba kom)">
            {stats.low_stock_items.length === 0 ? (
              <p className="text-sm text-muted">Shob stock thik ache.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {stats.low_stock_items.map((i) => (
                  <li
                    key={i.sku}
                    className="flex items-center justify-between gap-3"
                  >
                    <Link
                      href={`/admin/products/${i.id}`}
                      className="hover:underline"
                    >
                      {i.name}{" "}
                      <span className="text-muted">
                        ({i.color} / {i.size})
                      </span>
                    </Link>
                    <span
                      className={`font-medium ${
                        i.stock === 0 ? "text-red-600" : ""
                      }`}
                    >
                      {i.stock === 0 ? "Sold out" : `${i.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* Recent orders */}
      <Panel title="Recent orders">
        {recent.length === 0 ? (
          <p className="text-sm text-muted">Ekhono kono order nei.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="p-2">Order</th>
                  <th className="p-2">Date</th>
                  <th className="p-2">Customer</th>
                  <th className="p-2">Total</th>
                  <th className="p-2">Payment</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-0">
                    <td className="p-2 font-medium">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="underline"
                      >
                        {o.order_number}
                      </Link>
                    </td>
                    <td className="p-2 text-xs">{fmtDateTime(o.created_at)}</td>
                    <td className="p-2">{o.customer_name}</td>
                    <td className="p-2">{tk(Number(o.total))}</td>
                    <td className="p-2">
                      {PAYMENT_LABELS[o.payment_status] ?? o.payment_status}
                    </td>
                    <td className="p-2">{STATUS_LABELS[o.status] ?? o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}