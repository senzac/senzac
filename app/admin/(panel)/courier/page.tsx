import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { COURIERS, configuredCouriers } from "@/lib/couriers";
import CourierTest from "./CourierTest";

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

export default async function CourierPage() {
  await connection();
  await requireAdmin();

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

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Courier</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Courier-er key-gulo shurokkhar jonno <strong>.env.local</strong> file-e
        thake (website ba admin page-e na). Key boshale server restart koro.
        Tarpor ekhane <strong>Test connection</strong> chapo. Order page-e{" "}
        <strong>Send to courier</strong> box ashbe.
      </p>

      <div className="max-w-3xl space-y-5">
        {COURIERS.map((c) => {
          const on = connected.includes(c.id);
          const partial = !on && loginReady[c.id];
          return (
            <section key={c.id} className="space-y-3 border border-line bg-white p-5">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-medium uppercase tracking-wider">
                  {c.label}
                </h2>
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