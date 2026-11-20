"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ChartGrid from "@/components/admin/ChartGrid";
import { parseChart, EMPTY_CHART, type SizeChart } from "@/lib/size-chart";
import { saveTemplate, deleteTemplate } from "./actions";

export type TemplateItem = { id: string; name: string; chart: unknown };

export default function TemplatesManager({
  templates,
}: {
  templates: TemplateItem[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [chart, setChart] = useState<SizeChart>(EMPTY_CHART);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function reset() {
    setEditingId(null);
    setName("");
    setChart(EMPTY_CHART);
    setError(null);
  }

  function edit(t: TemplateItem) {
    setEditingId(t.id);
    setName(t.name);
    setChart(parseChart(t.chart));
    setError(null);
    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save() {
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await saveTemplate(editingId, name, chart);
    if (res.error) {
      setError(res.error);
    } else {
      setMessage("Template saved.");
      reset();
      router.refresh();
    }
    setBusy(false);
  }

  async function remove(t: TemplateItem) {
    if (!window.confirm(`"${t.name}" will be deleted. Charts already applied to products will not change. Continue?`)) {
      return;
    }
    setBusy(true);
    setError(null);
    const res = await deleteTemplate(t.id);
    if (res.error) setError(res.error);
    else {
      if (editingId === t.id) reset();
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <div className="max-w-3xl">
      <section className="mb-10 border border-line bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold">
          {editingId ? "Edit template" : "New template"}
        </h2>

        <label className="mb-4 block text-sm">
          Template name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Oversized Tee"
            className="mt-1 w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground"
          />
        </label>

        <ChartGrid value={chart} onChange={setChart} />

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {message && <p className="mt-3 text-sm text-green-700">{message}</p>}

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
          >
            {busy ? "Saving..." : editingId ? "Update template" : "Save template"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="border border-line px-6 py-2.5 text-sm uppercase tracking-wider"
            >
              Cancel
            </button>
          )}
        </div>
      </section>

      <h2 className="mb-3 text-lg font-semibold">Saved templates</h2>
      {templates.length === 0 ? (
        <p className="text-sm text-muted">No templates yet.</p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-white">
          {templates.map((t) => {
            const c = parseChart(t.chart);
            return (
              <li
                key={t.id}
                className="flex items-center justify-between gap-4 p-4 text-sm"
              >
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-muted">
                    {c.rows.length} sizes, {c.columns.join(", ")} (
                    {c.unit === "cm" ? "cm" : "inch"})
                  </p>
                </div>
                <div className="space-x-4">
                  <button
                    type="button"
                    onClick={() => edit(t)}
                    className="underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(t)}
                    disabled={busy}
                    className="text-red-600 underline disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}