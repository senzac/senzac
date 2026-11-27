"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { clearAllOrders } from "./actions";

const PHRASE = "DELETE ALL ORDERS";

export default function DangerZone({ total }: { total: number }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function clear() {
    if (
      !window.confirm(
        `This will permanently delete ${total} order(s) and all their records. Stock and coupon counts will be restored. This cannot be undone. Continue?`
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await clearAllOrders(text);
    if (res.error) setError(res.error);
    else {
      setMessage(`${res.deleted ?? 0} order(s) deleted.`);
      setText("");
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <section className="mt-12 border border-red-300 bg-white p-5">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-red-600">
        Danger zone
      </h2>
      <p className="mb-4 text-sm text-muted">
        Delete <strong>all</strong> orders (for removing test orders). Order
        items, status history, coupon usage, tracking and rate-limit records
        are also removed. Stock is returned and coupon counts are reset to 0.
        You can adjust stock afterwards from Inventory.
      </p>

      <label className="mb-1 block text-xs">
        Type <span className="font-mono font-semibold">{PHRASE}</span> to enable
        the button
      </label>
      <div className="flex flex-wrap gap-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={PHRASE}
          className="w-72 border border-line bg-white px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={clear}
          disabled={busy || text !== PHRASE || total === 0}
          className="border border-red-600 bg-red-600 px-6 py-2 text-xs uppercase tracking-wider text-white disabled:opacity-40"
        >
          {busy ? "Deleting..." : "Delete all orders"}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {message && <p className="mt-3 text-sm text-green-700">{message}</p>}
    </section>
  );
}