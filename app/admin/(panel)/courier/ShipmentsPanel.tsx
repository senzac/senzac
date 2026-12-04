"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { statusLabel } from "@/lib/couriers/status";
import { syncAllShipments } from "./sync-actions";

export type ShipmentRow = {
  id: string;
  orderId: string;
  orderNumber: string;
  customer: string;
  provider: string;
  consignmentId: string;
  trackingCode: string | null;
  trackingUrl: string | null;
  status: string | null;
  lastSynced: string | null;
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ShipmentsPanel({ rows }: { rows: ShipmentRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok?: boolean; message: string } | null>(
    null
  );

  async function syncAll() {
    setBusy(true);
    setResult(null);
    setResult(await syncAllShipments());
    router.refresh();
    setBusy(false);
  }

  return (
    <section className="max-w-4xl space-y-3 border border-line bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wider">
          Shipments
        </h2>
        <button
          type="button"
          onClick={syncAll}
          disabled={busy}
          className="border border-foreground px-5 py-2 text-xs uppercase tracking-wider transition-colors hover:bg-foreground hover:text-background disabled:opacity-60"
        >
          {busy ? "Checking..." : "Sync all now"}
        </button>
      </div>

      {result && (
        <p className={`text-sm ${result.ok ? "text-green-700" : "text-red-600"}`}>
          {result.message}
        </p>
      )}

      {rows.length === 0 ? (
        <p className="text-sm text-muted">
          No parcels sent yet. Open an order and use &quot;Send to courier&quot;.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                <th className="p-2">Order</th>
                <th className="p-2">Courier</th>
                <th className="p-2">Status</th>
                <th className="p-2">Tracking</th>
                <th className="p-2">Checked</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0">
                  <td className="p-2">
                    <Link
                      href={`/admin/orders/${r.orderId}`}
                      className="font-medium underline"
                    >
                      {r.orderNumber}
                    </Link>
                    <span className="block text-xs text-muted">{r.customer}</span>
                  </td>
                  <td className="p-2 capitalize">{r.provider}</td>
                  <td className="p-2">{statusLabel(r.status)}</td>
                  <td className="p-2 text-xs">
                    {r.trackingUrl ? (
                      <a
                        href={r.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        {r.trackingCode ?? r.consignmentId}
                      </a>
                    ) : (
                      <span className="font-mono">
                        {r.trackingCode ?? r.consignmentId}
                      </span>
                    )}
                  </td>
                  <td className="p-2 text-xs text-muted">
                    {r.lastSynced ? fmt(r.lastSynced) : "Not yet"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}