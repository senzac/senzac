"use client";

import { useState } from "react";
import { setRelatedProducts } from "./related-actions";

type Option = { id: string; name: string };

export default function RelatedProducts({
  productId,
  allProducts,
  selectedIds,
}: {
  productId: string;
  allProducts: Option[];
  selectedIds: string[];
}) {
  const [selected, setSelected] = useState<string[]>(selectedIds);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const nameOf = (id: string) =>
    allProducts.find((p) => p.id === id)?.name ?? "Unknown";
  const remaining = allProducts.filter((p) => !selected.includes(p.id));

  function touch() {
    setSaved(false);
    setError(null);
  }

  function add() {
    if (!pick || selected.length >= 12) return;
    touch();
    setSelected((s) => [...s, pick]);
    setPick("");
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= selected.length) return;
    touch();
    setSelected((s) => {
      const copy = [...s];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await setRelatedProducts(productId, selected);
    if (res.error) setError(res.error);
    else setSaved(true);
    setBusy(false);
  }

  return (
    <section className="mt-12 max-w-3xl border-t border-line pt-8">
      <h2 className="mb-1 text-xl font-semibold">Related products</h2>
      <p className="mb-4 text-sm text-muted">
        These products are shown below the product page. If you select none, the latest 4
        products are shown automatically.
      </p>

      {selected.length > 0 && (
        <ul className="mb-4 divide-y divide-line border border-line bg-white text-sm">
          {selected.map((id, i) => (
            <li key={id} className="flex items-center gap-3 p-3">
              <span className="flex-1">{nameOf(id)}</span>
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                className="border border-line px-2 py-0.5 disabled:opacity-30"
                aria-label="Move up"
              >
                &uarr;
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === selected.length - 1}
                className="border border-line px-2 py-0.5 disabled:opacity-30"
                aria-label="Move down"
              >
                &darr;
              </button>
              <button
                type="button"
                onClick={() => {
                  touch();
                  setSelected((s) => s.filter((x) => x !== id));
                }}
                className="text-red-600 underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mb-4 flex gap-3">
        <select
          value={pick}
          onChange={(e) => setPick(e.target.value)}
          className="flex-1 border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="">Add a product</option>
          {remaining.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={add}
          disabled={!pick}
          className="border border-foreground px-5 py-2 text-sm uppercase tracking-wider disabled:opacity-40"
        >
          Add
        </button>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {saved && <p className="mb-3 text-sm text-green-700">Saved.</p>}

      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save related products"}
      </button>
    </section>
  );
}