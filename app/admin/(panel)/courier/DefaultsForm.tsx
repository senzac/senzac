"use client";

import { useState } from "react";
import type { CourierDefaults } from "@/lib/courier-settings";
import { saveCourierDefaults } from "./sync-actions";

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

export default function DefaultsForm({ initial }: { initial: CourierDefaults }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await saveCourierDefaults(new FormData(e.currentTarget));
    if (res.error) setError(res.error);
    else setSaved(true);
    setBusy(false);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="max-w-4xl space-y-4 border border-line bg-white p-5"
    >
      <h2 className="text-sm font-medium uppercase tracking-wider">
        Defaults for &quot;Send to courier&quot;
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm">Default courier</label>
          <select name="courier" defaultValue={initial.courier} className={inputClass}>
            <option value="">First available</option>
            <option value="steadfast">Steadfast</option>
            <option value="pathao">Pathao</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">Default weight (kg)</label>
          <input
            name="weight"
            type="number"
            step="0.1"
            min="0.1"
            max="10"
            defaultValue={initial.weight}
            className={inputClass}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          name="markShipped"
          type="checkbox"
          defaultChecked={initial.markShipped}
        />
        Tick &quot;Mark the order as Shipped and email the customer&quot; by default
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-700">Saved.</p>}

      <button
        type="submit"
        disabled={busy}
        className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save defaults"}
      </button>
    </form>
  );
}