import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { COURIERS, configuredCouriers } from "@/lib/couriers";
import { mapStatus } from "@/lib/couriers/status";
import { parseCourierDefaults } from "@/lib/courier-settings";
import CourierTest from "./CourierTest";
import ShipmentsPanel, { type ShipmentRow } from "./ShipmentsPanel";
import DefaultsForm from "./DefaultsForm";

const ENV_HELP: Record<string, string[]> = {
  steadfast: ["STEADFAST_API_KEY", "STEADFAST_SECRET_KEY"],
  pathao: [
    "PATHAO_BASE_URL",
    "PATHAO_CLIENT_ID",
    "PATHAO_CLIENT_SECRET",
    "PATHAO_USERNAME",
    "PATHAO_PASSWORD",
    "PATHAO_STORE_ID",
  ],
};

type Joined = { order_number: string; customer_name: string };

export default async function CourierPage() {
  await connection();
  const { supabase } = await requireAdmin();

  const connected = configuredCouriers();

  const loginReady: Record<string, boolean> = {
    steadfast: !!(
      process.env.STEADFAST_API_KEY && process.env.STEADFAST_SECRET_KEY
    ),
    pathao: !!(
      process.env.PATHAO_CLIENT_ID &&
      process.env.PATHAO_CLIENT_SECRET &&
      process.env.PATHAO_USERNAME &&
      process.env.PATHAO_PASSWORD
    ),
  };

  const [{ data: ships }, { data: setting }] = await Promise.all([
    supabase
      .from("shipments")
      .select(
        "id, order_id, provider, consignment_id, tracking_code, tracking_url, status, last_synced_at, created_at, orders(order_number, customer_name)"
      )
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("site_settings").select("value").eq("key", "courier").maybeSingle(),
  ]);

  const rows: ShipmentRow[] = (ships ?? []).map((s) => {
    const raw = s.orders as unknown as Joined | Joined[] | null;
    const o = Array.isArray(raw) ? raw[0] : raw;
    return {
      id: s.id as string,
      orderId: s.order_id as string,
      orderNumber: o?.order_number ?? "?",
      customer: o?.customer_name ?? "",
      provider: s.provider as string,
      consignmentId: s.consignment_id as string,
      trackingCode: (s.tracking_code as string | null) ?? null,
      trackingUrl: (s.tracking_url as string | null) ?? null,
      status: (s.status as string | null) ?? null,
      lastSynced: (s.last_synced_at as string | null) ?? null,
    };
  });

  let delivered = 0;
  let problem = 0;
  let progress = 0;
  for (const r of rows) {
    if (!r.status) {
      progress++;
      continue;
    }
    const m = mapStatus(r.provider, r.status);
    if (m.orderStatus === "delivered") delivered++;
    else if (m.orderStatus === "returned" || m.final) problem++;
    else progress++;
  }

  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://your-domain.com").replace(
    /\/$/,
    ""
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-2 text-2xl font-semibold">Courier</h1>
        <p className="max-w-2xl text-sm text-muted">
          Parcel-er status courier theke nijei website-e ashe. Key-gulo shurokkhar
          jonno <strong>.env.local</strong> file-e thake (website ba admin page-e
          na).
        </p>
      </div>

      <div className="grid max-w-4xl gap-3 sm:grid-cols-3">
        {[
          { label: "In progress", n: progress },
          { label: "Delivered", n: delivered },
          { label: "Problem / returned", n: problem },
        ].map((t) => (
          <div key={t.label} className="border border-line bg-white p-4">
            <p className="text-xs uppercase tracking-wider text-muted">{t.label}</p>
            <p className="mt-1 text-2xl font-semibold">{t.n}</p>
          </div>
        ))}
      </div>

      <ShipmentsPanel rows={rows} />

      <DefaultsForm initial={parseCourierDefaults(setting?.value)} />

      <section className="max-w-4xl space-y-2 border border-line bg-white p-5 text-sm">
        <h2 className="text-sm font-medium uppercase tracking-wider">
          Automatic updates
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-muted">
          <li>
            <strong>Ekhon:</strong> <em>Sync all now</em> chapo, ba kono order page
            khulo (10 minute-er beshi purono hole nijei check kore).
          </li>
          <li>
            <strong>Live hole:</strong> timer (cron) prottek 15-30 minute-e nijei
            check korbe. Eta deploy-er shomoy setup hobe, URL:{" "}
            <span className="break-all font-mono text-xs text-foreground">
              {site}/api/cron/courier-sync
            </span>{" "}
            (CRON_SECRET lagbe).
          </li>
          <li>
            <strong>Pore:</strong> courier-er nijer push (webhook) jog kora jabe,
            tokhon status ek second-e ashbe.
          </li>
        </ul>
      </section>

      <div className="max-w-4xl space-y-5">
        <h2 className="text-sm font-medium uppercase tracking-wider">
          Connections
        </h2>
        {COURIERS.map((c) => {
          const on = connected.includes(c.id);
          const partial = !on && loginReady[c.id];
          return (
            <section key={c.id} className="space-y-3 border border-line bg-white p-5">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-medium uppercase tracking-wider">
                  {c.label}
                </h3>
                <span
                  className={`px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                    on
                      ? "bg-foreground text-background"
                      : "border border-line text-muted"
                  }`}
                >
                  {on ? "Ready" : partial ? "Store ID missing" : "Not set up"}
                </span>
              </div>

              <p className="text-xs text-muted">
                .env.local-e ei line-gulo lagbe:
              </p>
              <pre className="overflow-x-auto bg-background p-3 text-xs">
                {ENV_HELP[c.id].map((k) => `${k}=`).join("\n")}
              </pre>

              {loginReady[c.id] && <CourierTest id={c.id} />}
            </section>
          );
        })}
      </div>
    </div>
  );
}