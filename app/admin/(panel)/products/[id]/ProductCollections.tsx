"use client";

import { useState } from "react";
import Link from "next/link";
import { setProductCollections } from "./collection-actions";

export type CollectionOption = { id: string; name: string; is_active: boolean };

export default function ProductCollections({
  productId,
  collections,
  selectedIds,
}: {
  productId: string;
  collections: CollectionOption[];
  selectedIds: string[];
}) {
  const [selected, setSelected] = useState<string[]>(selectedIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function toggle(id: string) {
    setSaved(false);
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await setProductCollections(productId, selected);
    if (res.error) setError(res.error);
    else setSaved(true);
    setBusy(false);
  }

  return (
    <section className="mt-12 max-w-3xl border-t border-line pt-8">
      <h2 className="mb-4 text-xl font-semibold">Collections</h2>

      {collections.length === 0 ? (
        <p className="text-sm text-muted">
          Ekhono kono collection nei.{" "}
          <Link href="/admin/collections" className="underline">
            Collection banao
          </Link>
          .
        </p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {collections.map((c) => (
              <label key={c.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selected.includes(c.id)}
                  onChange={() => toggle(c.id)}
                />
                {c.name}
                {!c.is_active && <span className="text-muted">(hidden)</span>}
              </label>
            ))}
          </div>

          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          {saved && <p className="mb-3 text-sm text-green-700">Save hoyeche.</p>}

          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
          >
            {busy ? "Saving..." : "Save collections"}
          </button>
        </>
      )}
    </section>
  );
}