"use client";

import { useState } from "react";
import Link from "next/link";
import { updateVariant } from "../products/[id]/variant-actions";

export type InventoryRow = {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  isActive: boolean;
};

function Row({ row }: { row: InventoryRow }) {
  const [stock, setStock] = useState(String(row.stock));
  const [active, setActive] = useState(row.isActive);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);
    setError(null);
    const res = await updateVariant(row.id, row.productId, Number(stock), active);
    if (res.error) setError(res.error);
    else setMessage("Saved");
    setBusy(false);
  }

  const n = Number(row.stock);

  return (
    <tr className="border-b border-line last:border-0">
      <td className="p-3">
        <Link
          href={`/admin/products/${row.productId}`}
          className="font-medium hover:underline"
        >
          {row.productName}
        </Link>
      </td>
      <td className="p-3">
        {row.color} / {row.size}
      </td>
      <td className="p-3 text-xs">{row.sku}</td>
      <td className="p-3">
        <input
          type="number"
          min="0"
          step="1"
          value={stock}
          onChange={(e) => {
            setStock(e.target.value);
            setMessage(null);
          }}
          className={`w-20 border border-line bg-white px-2 py-1 text-sm ${
            n === 0 ? "border-red-400" : n <= 5 ? "border-yellow-500" : ""
          }`}
        />
      </td>
      <td className="p-3">
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => {
            setActive(e.target.checked);
            setMessage(null);
          }}
        />
      </td>
      <td className="p-3">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="underline disabled:opacity-50"
        >
          Save
        </button>
        {message && <span className="ml-2 text-green-700">{message}</span>}
        {error && <span className="ml-2 text-red-600">{error}</span>}
      </td>
    </tr>
  );
}

export default function InventoryTable({ rows }: { rows: InventoryRow[] }) {
  return (
    <div className="overflow-x-auto border border-line bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs uppercase text-muted">
          <tr>
            <th className="p-3">Product</th>
            <th className="p-3">Variant</th>
            <th className="p-3">SKU</th>
            <th className="p-3">Stock</th>
            <th className="p-3">Active</th>
            <th className="p-3"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <Row key={r.id + ":" + r.stock + ":" + r.isActive} row={r} />
          ))}
        </tbody>
      </table>
    </div>
  );
}