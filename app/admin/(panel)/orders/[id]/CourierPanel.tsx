"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendToCourier } from "../courier-actions";

export type ShipmentInfo = {
  provider: string;
  consignment_id: string;
  tracking_code: string | null;
  tracking_url: string | null;
  cod_amount: number;
  created_at: string;
} | null;

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function CourierPanel({
  orderId,
  shipment,
  providers,
  blockedReason,
  codAmount,
  alreadyShipped,
}: {
  orderId: string;
  shipment: ShipmentInfo;
  providers: { id: string; label: string }[];
  blockedReason: string | null;
  codAmount: number;
  alreadyShipped: boolean;
}) {
  const router = useRouter();
  const [provider, setProvider] = useState(providers[0]?.id ?? "");
  const [weight, setWeight] = useState("0.5");
  const [note, setNote] = useState("");
  const [markShipped, setMarkShipped] = useState(!alreadyShipped);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    const label = providers.find((p) => p.id === provider)?.label ?? provider;
    const cod =
      codAmount > 0
        ? `The courier will collect Tk ${codAmount} from the customer.`
        : "Nothing to collect (already paid).";
    if (!window.confirm(`Send this parcel to ${label}? ${cod}`)) return;

    setBusy(true);
    setError(null);
    const res = await sendToCourier({
      orderId,
      provider,
      weight: Number(weight),
      note,
      markShipped,
    });
    if (res.error) setError(res.error);
    else router.refresh();
    setBusy(false);
  }

  if (shipment) {
    const label =
      providers.find((p) => p.id === shipment.provider)?.label ??
      (shipment.provider === "pathao" ? "Pathao" : "Steadfast");
    return (
      <section className="border border-line bg-white p-5 text-sm">
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
          Courier
        </h2>
        <p className="font-medium">{label}</p>
        <p className="mt-2">
          Consignment ID:{" "}
          <span className="font-mono font-medium">{shipment.consignment_id}</span>
        </p>
        {shipment.tracking_code && (
          <p>
            Tracking code:{" "}
            <span className="font-mono font-medium">{shipment.tracking_code}</span>
          </p>
        )}
        <p className="mt-2 text-muted">
          Cash to collect:{" "}
          <span className="font-medium text-foreground">
            Tk {Number(shipment.cod_amount)}
          </span>
        </p>
        <p className="text-xs text-muted">Sent {fmt(shipment.created_at)}</p>
        {shipment.tracking_url && (
          <a
            href={shipment.tracking_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block border border-line px-4 py-2 text-[11px] uppercase tracking-wider hover:bg-foreground hover:text-background"
          >
            Track parcel
          </a>
        )}
      </section>
    );
  }

  return (
    <section className="border border-line bg-white p-5 text-sm">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
        Send to courier
      </h2>

      {blockedReason ? (
        <p className="text-muted">{blockedReason}</p>
      ) : providers.length === 0 ? (
        <p className="text-muted">
          No courier is connected yet. Ask the admin to add the courier keys
          (Admin &rarr; Courier).
        </p>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs">Courier</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className={inputClass}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs">Weight (kg)</label>
              <input
                type="number"
                min="0.1"
                max="10"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs">Note for rider (optional)</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              className={inputClass}
            />
          </div>

          <p>
            Cash to collect:{" "}
            <span className="font-semibold">
              {codAmount > 0 ? `Tk ${codAmount}` : "Tk 0 (already paid)"}
            </span>
          </p>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={markShipped}
              onChange={(e) => setMarkShipped(e.target.checked)}
            />
            Mark the order as Shipped and email the customer
          </label>

          {error && <p className="text-red-600">{error}</p>}

          <button
            type="button"
            onClick={send}
            disabled={busy}
            className="bg-foreground px-6 py-2.5 text-xs uppercase tracking-wider text-background disabled:opacity-60"
          >
            {busy ? "Sending..." : "Send to courier"}
          </button>
        </div>
      )}
    </section>
  );
}