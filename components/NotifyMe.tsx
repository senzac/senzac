"use client";

import { useState } from "react";
import { subscribeBackInStock } from "@/app/(shop)/products/[slug]/notify-actions";

export type SoldOutVariant = { id: string; label: string };

export default function NotifyMe({ variants }: { variants: SoldOutVariant[] }) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    setError(null);
    setDone(false);
    const res = await subscribeBackInStock(
      variantId,
      String(fd.get("email") ?? "")
    );
    if (res.error) setError(res.error);
    else {
      setDone(true);
      form.reset();
    }
    setBusy(false);
  }

  return (
    <div className="border border-line bg-white p-5">
      <p className="mb-1 text-sm font-medium uppercase tracking-wider">
        Sold out? Get notified
      </p>
      <p className="mb-4 text-xs text-muted">
        Enter your email and we will let you know when it is back in stock.
      </p>
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <select
          value={variantId}
          onChange={(e) => setVariantId(e.target.value)}
          className="border border-line bg-white px-3 py-2.5 text-sm"
        >
          {variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        <input
          name="email"
          type="email"
          required
          maxLength={120}
          placeholder="Your email"
          className="flex-1 border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-foreground"
        />
        <button
          type="submit"
          disabled={busy}
          className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
        >
          {busy ? "Saving..." : "Notify me"}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {done && (
        <p className="mt-3 text-sm text-green-700">
          Done! We will email you when it is available.
        </p>
      )}
    </div>
  );
}