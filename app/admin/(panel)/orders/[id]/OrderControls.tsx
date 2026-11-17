"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STATUS_LABELS } from "@/lib/order-status";
import { approvePayment, rejectPayment, updateOrderStatus } from "../actions";

const NEXT_STATUSES = [
  "confirmed",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "returned",
];

export default function OrderControls({
  orderId,
  status,
  paymentStatus,
  method,
}: {
  orderId: string;
  status: string;
  paymentStatus: string;
  method: string;
}) {
  const router = useRouter();
  const [next, setNext] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closed = status === "cancelled" || status === "payment_rejected";
  const needsVerify =
    method !== "cod" && paymentStatus === "pending_verification" && !closed;

  async function done(res: { error?: string }) {
    if (res.error) setError(res.error);
    else {
      setNote("");
      setNext("");
      router.refresh();
    }
    setBusy(false);
  }

  async function approve() {
    if (!window.confirm("Payment verify kora hoyeche? Order Confirmed hobe.")) return;
    setBusy(true);
    setError(null);
    await done(await approvePayment(orderId));
  }

  async function reject() {
    const reason = window.prompt(
      "Reject-er karon (optional). Order cancel hobe, stock ferot jabe:"
    );
    if (reason === null) return;
    setBusy(true);
    setError(null);
    await done(await rejectPayment(orderId, reason));
  }

  async function update() {
    if (!next) return;
    if (
      next === "cancelled" &&
      !window.confirm("Order cancel korben? Stock ferot jabe.")
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    await done(await updateOrderStatus(orderId, next, note));
  }

  if (closed) {
    return (
      <p className="text-sm text-muted">
        Ei order {STATUS_LABELS[status]}. Stock ferot deya hoyeche, ar bodlano
        jabe na.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {needsVerify && (
        <div className="border border-line bg-white p-4">
          <p className="mb-3 text-sm font-medium">Payment verify koro</p>
          <p className="mb-3 text-xs text-muted">
            bKash/Nagad app-e Transaction ID ar amount mililey Approve koro.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={approve}
              disabled={busy}
              className="bg-foreground px-5 py-2 text-sm uppercase tracking-wider text-background disabled:opacity-60"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={reject}
              disabled={busy}
              className="border border-red-600 px-5 py-2 text-sm uppercase tracking-wider text-red-600 disabled:opacity-60"
            >
              Reject
            </button>
          </div>
        </div>
      )}

      <div className="border border-line bg-white p-4">
        <p className="mb-3 text-sm font-medium">Status bodlao</p>
        <div className="space-y-3">
          <select
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className="w-full border border-line bg-white px-3 py-2 text-sm"
          >
            <option value="">Notun status select koro</option>
            {NEXT_STATUSES.filter((s) => s !== status).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder="Note (optional, customer-ke dekhano jete pare)"
            className="w-full border border-line bg-white px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={update}
            disabled={busy || !next}
            className="bg-foreground px-5 py-2 text-sm uppercase tracking-wider text-background disabled:opacity-40"
          >
            {busy ? "Updating..." : "Update status"}
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}