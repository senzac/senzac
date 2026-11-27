"use client";

import { useState } from "react";
import { HOME_SECTIONS, type HomeSectionState } from "@/lib/homepage";
import { saveHomepage } from "./actions";

export default function HomepageManager({
  initial,
}: {
  initial: HomeSectionState[];
}) {
  const [items, setItems] = useState<HomeSectionState[]>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const label = (id: string) =>
    HOME_SECTIONS.find((s) => s.id === id)?.label ?? id;

  function touch() {
    setSaved(false);
    setError(null);
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    touch();
    setItems((list) => {
      const copy = [...list];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  function toggle(i: number) {
    touch();
    setItems((list) =>
      list.map((it, idx) => (idx === i ? { ...it, enabled: !it.enabled } : it))
    );
  }

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await saveHomepage(
      items.map((i) => i.id),
      items.filter((i) => !i.enabled).map((i) => i.id)
    );
    if (res.error) setError(res.error);
    else setSaved(true);
    setBusy(false);
  }

  return (
    <div className="max-w-2xl">
      <ul className="mb-6 divide-y divide-line border border-line bg-white">
        {items.map((it, i) => (
          <li key={it.id} className="flex items-center gap-3 p-3">
            <span className="w-6 text-center text-xs text-muted">{i + 1}</span>
            <span
              className={`flex-1 text-sm ${it.enabled ? "" : "text-muted line-through"}`}
            >
              {label(it.id)}
            </span>
            <label className="flex items-center gap-2 text-xs uppercase tracking-wider">
              <input
                type="checkbox"
                checked={it.enabled}
                onChange={() => toggle(i)}
              />
              Show
            </label>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label="Move up"
                className="border border-line px-2 py-1 disabled:opacity-30"
              >
                &uarr;
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === items.length - 1}
                aria-label="Move down"
                className="border border-line px-2 py-1 disabled:opacity-30"
              >
                &darr;
              </button>
            </div>
          </li>
        ))}
      </ul>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {saved && <p className="mb-3 text-sm text-green-700">Saved. Homepage updated.</p>}

      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="bg-foreground px-8 py-3 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save order"}
      </button>
    </div>
  );
}