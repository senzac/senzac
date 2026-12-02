"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STATUS_LABELS } from "@/lib/order-status";
import {
  approvePayment,
  rejectPayment,
  updateOrderStatus,
  deleteOrder,
} from "../actions";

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
  canDelete,
}: {
  orderId: string;
  status: string;
  paymentStatus: string;
  method: string;
  canDelete: boolean;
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
    if (!window.confirm("Have you verified this payment? The order will be marked Confirmed.")) return;
    setBusy(true);
    setError(null);
    await done(await approvePayment(orderId));
  }

  async function reject() {
    const reason = window.prompt(
      "Reason for rejecting (optional). The order will be cancelled and stock returned:"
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
      !window.confirm("Cancel this order? Stock will be returned.")
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    await done(await updateOrderStatus(orderId, next, note));
  }

  async function remove() {
    if (
      !window.confirm(
        "Delete this order permanently? Its records will be removed and stock will be returned. This cannot be undone."
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    const res = await deleteOrder(orderId);
    if (res.error) {
      setError(res.error);
      setBusy(false);
      return;
    }
    router.push("/admin/orders");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {closed ? (
        <p className="text-sm text-muted">
          This order is {STATUS_LABELS[status]}. Stock has been returned and the
          order cannot be changed.
        </p>
      ) : (
        <>
          {needsVerify && (
            <div className="border border-line bg-white p-4">
              <p className="mb-3 text-sm font-medium">Verify payment</p>
              <p className="mb-3 text-xs text-muted">
                Approve only if the Transaction ID and amount match in your
                bKash/Nagad app.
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
            <p className="mb-3 text-sm font-medium">Update status</p>
            <div className="space-y-3">
              <select
                value={next}
                onChange={(e) => setNext(e.target.value)}
                className="w-full border border-line bg-white px-3 py-2 text-sm"
              >
                <option value="">Select a new status</option>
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
                placeholder="Note (optional, may be shown to the customer)"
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
        </>
      )}

      {canDelete && (
        <div className="border border-red-200 bg-white p-4">
          <p className="mb-1 text-sm font-medium text-red-600">Delete order</p>
          <p className="mb-3 text-xs text-muted">
            Permanently removes this order and its records. Stock is returned.
          </p>
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className="border border-red-600 px-5 py-2 text-xs uppercase tracking-wider text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-40"
          >
            Delete this order
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}