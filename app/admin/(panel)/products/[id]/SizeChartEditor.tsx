"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ChartGrid from "@/components/admin/ChartGrid";
import { parseChart, type SizeChart } from "@/lib/size-chart";
import { updateSizeChart } from "./size-chart-actions";
import { saveTemplate } from "../../size-charts/actions";

export type TemplateOption = { id: string; name: string; chart: unknown };

export default function SizeChartEditor({
  productId,
  chart,
  templates,
}: {
  productId: string;
  chart: unknown;
  templates: TemplateOption[];
}) {
  const router = useRouter();
  const [value, setValue] = useState<SizeChart>(parseChart(chart));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function change(v: SizeChart) {
    setValue(v);
    setError(null);
    setMessage(null);
  }

  function loadTemplate(id: string) {
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    if (
      value.rows.length > 0 &&
      !window.confirm("This will replace the current size chart. Load the template?")
    ) {
      return;
    }
    change(parseChart(t.chart));
    setMessage(
      `"${t.name}" loaded. You can edit it now, then click Save.`
    );
  }

  async function save() {
    setBusy(true);
    setError(null);
    setMessage(null);
    const payload = value.rows.length === 0 ? null : value;
    const res = await updateSizeChart(productId, payload);
    if (res.error) setError(res.error);
    else setMessage("Size chart saved.");
    setBusy(false);
  }

  async function saveAsTemplate() {
    const name = window.prompt("Template name (e.g. Oversized Tee):");
    if (!name) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await saveTemplate(null, name, value);
    if (res.error) setError(res.error);
    else {
      setMessage(`Template "${name.trim()}" saved.`);
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <section className="mt-12 max-w-3xl border-t border-line pt-8">
      <h2 className="mb-1 text-xl font-semibold">Size chart</h2>
      <p className="mb-4 text-sm text-muted">
        This product's own size chart. If you load a template and edit it here,
        only this product's chart changes.
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <select
          value=""
          onChange={(e) => loadTemplate(e.target.value)}
          className="border border-line bg-white px-2 py-1.5"
        >
          <option value="">
            {templates.length === 0
              ? "No templates yet"
              : "Load from template"}
          </option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={saveAsTemplate}
          disabled={busy || value.rows.length === 0}
          className="border border-line px-3 py-1.5 hover:bg-white disabled:opacity-40"
        >
          Save as template
        </button>
      </div>

      <ChartGrid value={value} onChange={change} />

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {message && <p className="mt-3 text-sm text-green-700">{message}</p>}

      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="mt-4 bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save size chart"}
      </button>
    </section>
  );
}