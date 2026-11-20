"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createCoupon, updateCoupon, deleteCoupon } from "./actions";

export type CouponItem = {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  expires_at: string | null;
  expired: boolean;
  usage_limit: number | null;
  per_customer_limit: number | null;
  used_count: number;
  is_active: boolean;
};

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

// Database-er UTC time ke Bangladesh (UTC+6) time-e dekhano
function toDhakaLocal(iso: string | null) {
  if (!iso) return "";
  const ms = new Date(iso).getTime() + 6 * 3600 * 1000;
  return new Date(ms).toISOString().slice(0, 16);
}

function fmtDate(iso: string | null) {
  if (!iso) return "No expiry";
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function CouponForm({
  initial,
  onDone,
  onCancel,
}: {
  initial: CouponItem | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError(null);
    const fd = new FormData(form);
    const res = initial
      ? await updateCoupon(initial.id, fd)
      : await createCoupon(fd);
    if (res.error) {
      setError(res.error);
    } else {
      form.reset();
      onDone();
    }
    setBusy(false);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mb-10 max-w-xl space-y-4 border border-line bg-white p-5"
    >
      <h2 className="text-lg font-semibold">
        {initial ? "Edit coupon" : "New coupon"}
      </h2>

      <div>
        <label className="mb-1 block text-sm">Coupon code *</label>
        <input
          name="code"
          required
          defaultValue={initial?.code ?? ""}
          placeholder="SAVE10"
          className={`${inputClass} uppercase`}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">Discount type *</label>
          <select
            name="discount_type"
            defaultValue={initial?.discount_type ?? "percentage"}
            className={inputClass}
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed amount (Tk)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">Discount value *</label>
          <input
            name="discount_value"
            type="number"
            min="0"
            step="any"
            required
            defaultValue={initial?.discount_value ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">Minimum order amount (Tk)</label>
          <input
            name="min_order_amount"
            type="number"
            min="0"
            step="1"
            defaultValue={initial?.min_order_amount ?? 0}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm">Expiry (Bangladesh time)</label>
          <input
            name="expires_at"
            type="datetime-local"
            defaultValue={toDhakaLocal(initial?.expires_at ?? null)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">Total usage limit</label>
          <input
            name="usage_limit"
            type="number"
            min="1"
            step="1"
            defaultValue={initial?.usage_limit ?? ""}
            placeholder="Empty = unlimited"
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm">Per-customer limit</label>
          <input
            name="per_customer_limit"
            type="number"
            min="1"
            step="1"
            defaultValue={initial?.per_customer_limit ?? ""}
            placeholder="Empty = unlimited"
            className={inputClass}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          name="is_active"
          type="checkbox"
          defaultChecked={initial ? initial.is_active : true}
        />
        Active
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
        >
          {busy ? "Saving..." : initial ? "Save changes" : "Add coupon"}
        </button>
        {initial && (
          <button
            type="button"
            onClick={onCancel}
            className="border border-line px-6 py-2.5 text-sm uppercase tracking-wider"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function CouponsManager({ coupons }: { coupons: CouponItem[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<CouponItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(c: CouponItem) {
    if (!window.confirm(`"${c.code}" will be deleted. Continue?`)) return;
    setBusy(true);
    setError(null);
    const res = await deleteCoupon(c.id);
    if (res.error) setError(res.error);
    if (editing?.id === c.id) setEditing(null);
    router.refresh();
    setBusy(false);
  }

  return (
    <div>
      <CouponForm
        key={editing?.id ?? "new"}
        initial={editing}
        onDone={() => {
          setEditing(null);
          router.refresh();
        }}
        onCancel={() => setEditing(null)}
      />

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {coupons.length === 0 ? (
        <p className="text-sm text-muted">No coupons yet.</p>
      ) : (
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Code</th>
                <th className="p-3">Discount</th>
                <th className="p-3">Min order</th>
                <th className="p-3">Expiry</th>
                <th className="p-3">Used</th>
                <th className="p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className="p-3 font-medium">{c.code}</td>
                  <td className="p-3">
                    {c.discount_type === "percentage"
                      ? `${c.discount_value}% off`
                      : `Tk ${c.discount_value} off`}
                  </td>
                  <td className="p-3">Tk {c.min_order_amount}</td>
                  <td className="p-3">
                    {fmtDate(c.expires_at)}
                    {c.expired && <span className="ml-1 text-red-600">(expired)</span>}
                  </td>
                  <td className="p-3">
                    {c.used_count}
                    {c.usage_limit !== null ? ` / ${c.usage_limit}` : ""}
                    {c.per_customer_limit !== null && (
                      <span className="block text-xs text-muted">
                        {c.per_customer_limit} per customer
                      </span>
                    )}
                  </td>
                  <td className="p-3">{c.is_active ? "Active" : "Off"}</td>
                  <td className="space-x-3 p-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(c)}
                      disabled={busy}
                      className="text-red-600 underline disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}