"use client";

import { useState } from "react";
import type { PaymentSettings } from "@/lib/payment-settings";
import { savePaymentSettings } from "./actions";

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function MethodBox({
  prefix,
  title,
  value,
}: {
  prefix: "bkash" | "nagad";
  title: string;
  value: PaymentSettings["bkash"];
}) {
  return (
    <section className="space-y-3 border border-line bg-white p-5">
      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          name={`${prefix}_enabled`}
          defaultChecked={value.enabled}
        />
        Enable {title}
      </label>
      <div>
        <label className="mb-1 block text-sm">{title} number</label>
        <input
          name={`${prefix}_number`}
          defaultValue={value.number}
          placeholder="01XXXXXXXXX"
          className={inputClass}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm">Instructions for the customer</label>
        <textarea
          name={`${prefix}_instructions`}
          rows={3}
          defaultValue={value.instructions}
          placeholder="Send Money to this number, then enter the Transaction ID."
          className={inputClass}
        />
      </div>
    </section>
  );
}

export default function PaymentForm({ settings }: { settings: PaymentSettings }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await savePaymentSettings(new FormData(e.currentTarget));
    if (res.error) setError(res.error);
    else setSaved(true);
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-5">
      <MethodBox prefix="bkash" title="bKash" value={settings.bkash} />
      <MethodBox prefix="nagad" title="Nagad" value={settings.nagad} />

      <section className="border border-line bg-white p-5">
        <label className="flex items-center gap-2 font-medium">
          <input
            type="checkbox"
            name="cod_enabled"
            defaultChecked={settings.cod.enabled}
          />
          Enable Cash on Delivery
        </label>
      </section>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-700">Saved.</p>}

      <button
        type="submit"
        disabled={busy}
        className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}