"use client";

import { useState } from "react";
import { testCourier, listStores } from "./actions";

type Store = { id: string; name: string; address: string };

export default function CourierTest({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok?: boolean; message: string } | null>(
    null
  );
  const [stores, setStores] = useState<Store[]>([]);

  async function run() {
    setBusy(true);
    setResult(null);
    setStores([]);
    setResult(await testCourier(id));
    setBusy(false);
  }

  async function showStores() {
    setBusy(true);
    setResult(null);
    const res = await listStores();
    setResult({ ok: res.ok, message: res.message });
    setStores(res.stores ?? []);
    setBusy(false);
  }

  const btn =
    "border border-foreground px-5 py-2 text-xs uppercase tracking-wider transition-colors hover:bg-foreground hover:text-background disabled:opacity-60";

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={run} disabled={busy} className={btn}>
          {busy ? "Please wait..." : "Test connection"}
        </button>
        {id === "pathao" && (
          <button type="button" onClick={showStores} disabled={busy} className={btn}>
            Show my stores
          </button>
        )}
      </div>

      {result && (
        <p
          className={`mt-2 text-sm ${result.ok ? "text-green-700" : "text-red-600"}`}
        >
          {result.message}
        </p>
      )}

      {stores.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm">
          {stores.map((s) => (
            <li key={s.id} className="border border-line p-3">
              <p>
                Store ID:{" "}
                <span className="font-mono text-base font-semibold">{s.id}</span>
              </p>
              <p className="text-xs text-muted">
                {s.name}
                {s.address && ` - ${s.address}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}