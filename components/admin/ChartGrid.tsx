"use client";

import type { SizeChart } from "@/lib/size-chart";

const STANDARD_COLUMNS = ["Chest", "Length", "Sleeve", "Shoulder"];
const PRESET_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

const inputClass =
  "w-full min-w-20 border border-line bg-white px-2 py-1.5 text-sm outline-none focus:border-foreground";

export default function ChartGrid({
  value,
  onChange,
}: {
  value: SizeChart;
  onChange: (v: SizeChart) => void;
}) {
  const { unit, columns, rows } = value;

  function addColumn() {
    onChange({
      ...value,
      columns: [...columns, ""],
      rows: rows.map((r) => ({ ...r, values: [...r.values, ""] })),
    });
  }

  function useStandardColumns() {
    onChange({
      ...value,
      columns: STANDARD_COLUMNS,
      rows: rows.map((r) => ({ ...r, values: STANDARD_COLUMNS.map(() => "") })),
    });
  }

  function removeColumn(i: number) {
    onChange({
      ...value,
      columns: columns.filter((_, idx) => idx !== i),
      rows: rows.map((r) => ({
        ...r,
        values: r.values.filter((_, idx) => idx !== i),
      })),
    });
  }

  function renameColumn(i: number, name: string) {
    onChange({
      ...value,
      columns: columns.map((c, idx) => (idx === i ? name : c)),
    });
  }

  function addRow() {
    onChange({
      ...value,
      rows: [...rows, { size: "", values: columns.map(() => "") }],
    });
  }

  function removeRow(i: number) {
    onChange({ ...value, rows: rows.filter((_, idx) => idx !== i) });
  }

  function setSize(i: number, size: string) {
    onChange({
      ...value,
      rows: rows.map((r, idx) => (idx === i ? { ...r, size } : r)),
    });
  }

  function setValue(ri: number, ci: number, v: string) {
    onChange({
      ...value,
      rows: rows.map((r, idx) =>
        idx === ri
          ? { ...r, values: r.values.map((x, j) => (j === ci ? v : x)) }
          : r
      ),
    });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          Unit
          <select
            value={unit}
            onChange={(e) =>
              onChange({ ...value, unit: e.target.value === "cm" ? "cm" : "inch" })
            }
            className="border border-line bg-white px-2 py-1.5"
          >
            <option value="inch">Inches</option>
            <option value="cm">Centimeters</option>
          </select>
        </label>

        {columns.length === 0 && (
          <button
            type="button"
            onClick={useStandardColumns}
            className="border border-line px-3 py-1.5 hover:bg-white"
          >
            Use Chest / Length / Sleeve / Shoulder
          </button>
        )}
        <button
          type="button"
          onClick={addColumn}
          className="border border-line px-3 py-1.5 hover:bg-white"
        >
          + Add column
        </button>
        <button
          type="button"
          onClick={addRow}
          disabled={columns.length === 0}
          className="border border-line px-3 py-1.5 hover:bg-white disabled:opacity-40"
        >
          + Add size row
        </button>
      </div>

      {columns.length > 0 && (
        <div className="overflow-x-auto border border-line bg-white p-3">
          <datalist id="preset-sizes">
            {PRESET_SIZES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>

          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="p-1 text-xs uppercase text-muted">Size</th>
                {columns.map((col, i) => (
                  <th key={i} className="p-1">
                    <div className="flex items-center gap-1">
                      <input
                        value={col}
                        onChange={(e) => renameColumn(i, e.target.value)}
                        placeholder="Column"
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => removeColumn(i)}
                        aria-label="Remove column"
                        className="px-1 text-red-600"
                      >
                        &times;
                      </button>
                    </div>
                  </th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  <td className="p-1">
                    <input
                      list="preset-sizes"
                      value={r.size}
                      onChange={(e) => setSize(ri, e.target.value)}
                      placeholder="Size"
                      className={inputClass}
                    />
                  </td>
                  {r.values.map((v, ci) => (
                    <td key={ci} className="p-1">
                      <input
                        value={v}
                        onChange={(e) => setValue(ri, ci, e.target.value)}
                        className={inputClass}
                      />
                    </td>
                  ))}
                  <td className="p-1">
                    <button
                      type="button"
                      onClick={() => removeRow(ri)}
                      aria-label="Remove row"
                      className="px-1 text-red-600"
                    >
                      &times;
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