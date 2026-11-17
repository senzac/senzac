"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBundle, updateBundle, deleteBundle } from "./actions";

export type BundleItem = {
  id: string;
  name: string;
  quantity: number;
  total_price: number;
  product_id: string | null;
  is_active: boolean;
};

export type ProductOption = { id: string; name: string };

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function BundleForm({
  initial,
  products,
  onDone,
  onCancel,
}: {
  initial: BundleItem | null;
  products: ProductOption[];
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
      ? await updateBundle(initial.id, fd)
      : await createBundle(fd);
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
        {initial ? "Edit bundle offer" : "New bundle offer"}
      </h2>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">Koyta T-shirt (quantity) *</label>
          <input
            name="quantity"
            type="number"
            min="2"
            max="20"
            step="1"
            required
            defaultValue={initial?.quantity ?? 2}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm">Total price (Tk) *</label>
          <input
            name="total_price"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={initial?.total_price ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm">Naam (optional)</label>
        <input
          name="name"
          defaultValue={initial?.name ?? ""}
          placeholder="Buy 2 Combo"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm">Kon product-e kaj korbe</label>
        <select
          name="product_id"
          defaultValue={initial?.product_id ?? ""}
          className={inputClass}
        >
          <option value="">Shob product (general offer)</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              Shudhu: {p.name}
            </option>
          ))}
        </select>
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
          {busy ? "Saving..." : initial ? "Save changes" : "Add offer"}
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

export default function BundlesManager({
  bundles,
  products,
}: {
  bundles: BundleItem[];
  products: ProductOption[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<BundleItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productName = (id: string | null) =>
    id ? products.find((p) => p.id === id)?.name ?? "Unknown product" : "Shob product";

  async function remove(b: BundleItem) {
    if (!window.confirm(`"${b.name}" delete korben?`)) return;
    setBusy(true);
    setError(null);
    const res = await deleteBundle(b.id);
    if (res.error) setError(res.error);
    if (editing?.id === b.id) setEditing(null);
    router.refresh();
    setBusy(false);
  }

  return (
    <div>
      <BundleForm
        key={editing?.id ?? "new"}
        initial={editing}
        products={products}
        onDone={() => {
          setEditing(null);
          router.refresh();
        }}
        onCancel={() => setEditing(null)}
      />

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {bundles.length === 0 ? (
        <p className="text-sm text-muted">Ekhono kono bundle offer nei.</p>
      ) : (
        <div className="max-w-3xl overflow-x-auto border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Offer</th>
                <th className="p-3">Applies to</th>
                <th className="p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {bundles.map((b) => (
                <tr key={b.id} className="border-b border-line last:border-0">
                  <td className="p-3">
                    <p className="font-medium">
                      Buy {b.quantity} for Tk {b.total_price}
                    </p>
                    <p className="text-xs text-muted">{b.name}</p>
                  </td>
                  <td className="p-3">{productName(b.product_id)}</td>
                  <td className="p-3">{b.is_active ? "Active" : "Off"}</td>
                  <td className="space-x-3 p-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(b);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(b)}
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