"use client";

import { useState } from "react";
import { addVariant, updateVariant, deleteVariant } from "./variant-actions";

export type Variant = {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  is_active: boolean;
};

const PRESET_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const PRESET_COLORS = [
  "Black",
  "White",
  "Navy",
  "Grey",
  "Red",
  "Blue",
  "Green",
  "Olive",
  "Beige",
  "Brown",
  "Pink",
  "Yellow",
  "Purple",
];

const NEW = "__new__";

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function mergeOptions(presets: string[], known: string[], upper: boolean) {
  const seen = new Set<string>();
  const out: string[] = [];
  // Age database-e thaka (ager use kora) nam, tarpor preset
  for (const item of [...known, ...presets]) {
    const v = upper ? item.trim().toUpperCase() : item.trim();
    const key = v.toLowerCase();
    if (!v || seen.has(key)) continue;
    seen.add(key);
    out.push(v);
  }
  return out;
}

function VariantRow({
  variant,
  productId,
  onError,
}: {
  variant: Variant;
  productId: string;
  onError: (msg: string | null) => void;
}) {
  const [stock, setStock] = useState(String(variant.stock));
  const [active, setActive] = useState(variant.is_active);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    onError(null);
    const res = await updateVariant(
      variant.id,
      productId,
      Number(stock),
      active
    );
    if (res.error) onError(res.error);
    setBusy(false);
  }

  async function remove() {
    if (!window.confirm(`${variant.size} / ${variant.color} will be deleted. Continue?`)) {
      return;
    }
    setBusy(true);
    onError(null);
    const res = await deleteVariant(variant.id, productId);
    if (res.error) onError(res.error);
    setBusy(false);
  }

  return (
    <tr className="border-b border-line last:border-0">
      <td className="p-3 font-medium">{variant.size}</td>
      <td className="p-3">{variant.color}</td>
      <td className="p-3 text-xs">{variant.sku}</td>
      <td className="p-3">
        <input
          type="number"
          min="0"
          step="1"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          className="w-20 border border-line bg-white px-2 py-1 text-sm"
        />
      </td>
      <td className="p-3">
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
        />
      </td>
      <td className="space-x-3 p-3 text-right">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="underline disabled:opacity-50"
        >
          Save
        </button>
        <button
          type="button"
          onClick={remove}
          disabled={busy}
          className="text-red-600 underline disabled:opacity-50"
        >
          Delete
        </button>
      </td>
    </tr>
  );
}

export default function VariantsManager({
  productId,
  variants,
  knownSizes,
  knownColors,
}: {
  productId: string;
  variants: Variant[];
  knownSizes: string[];
  knownColors: string[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [sizeChoice, setSizeChoice] = useState("");
  const [customSize, setCustomSize] = useState("");
  const [colorChoice, setColorChoice] = useState("");
  const [customColor, setCustomColor] = useState("");

  const sizeOptions = mergeOptions(PRESET_SIZES, knownSizes, true).sort(
    (a, b) => {
      const ia = PRESET_SIZES.indexOf(a);
      const ib = PRESET_SIZES.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    }
  );
  const colorOptions = mergeOptions(PRESET_COLORS, knownColors, false);

  async function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;

    const size = sizeChoice === NEW ? customSize.trim() : sizeChoice;
    const color = colorChoice === NEW ? customColor.trim() : colorChoice;

    if (!size) return setError("Please select or add a size.");
    if (!color) return setError("Please select or add a color.");

    const fd = new FormData(form);
    fd.set("size", size);
    fd.set("color", color);

    setBusy(true);
    setError(null);
    const res = await addVariant(productId, fd);
    if (res.error) {
      setError(res.error);
    } else {
      form.reset();
      setSizeChoice("");
      setCustomSize("");
      setColorChoice("");
      setCustomColor("");
    }
    setBusy(false);
  }

  return (
    <section className="mt-12 max-w-3xl border-t border-line pt-8">
      <h2 className="mb-4 text-xl font-semibold">Variants (size, color, stock)</h2>

      {variants.length === 0 ? (
        <p className="mb-4 text-sm text-muted">
          No variants yet. Add one below.
        </p>
      ) : (
        <div className="mb-6 overflow-x-auto border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Size</th>
                <th className="p-3">Color</th>
                <th className="p-3">SKU</th>
                <th className="p-3">Stock</th>
                <th className="p-3">Active</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <VariantRow
                  key={v.id + ":" + v.stock + ":" + v.is_active}
                  variant={v}
                  productId={productId}
                  onError={setError}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form onSubmit={onAdd} className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {/* Size */}
        <div className="flex flex-col gap-2">
          <select
            value={sizeChoice}
            onChange={(e) => setSizeChoice(e.target.value)}
            className={inputClass}
          >
            <option value="">Size</option>
            {sizeOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value={NEW}>+ Add new size</option>
          </select>
          {sizeChoice === NEW && (
            <input
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
              placeholder="New size"
              className={inputClass}
            />
          )}
        </div>

        {/* Color */}
        <div className="flex flex-col gap-2">
          <select
            value={colorChoice}
            onChange={(e) => setColorChoice(e.target.value)}
            className={inputClass}
          >
            <option value="">Color</option>
            {colorOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value={NEW}>+ Add new color</option>
          </select>
          {colorChoice === NEW && (
            <input
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value)}
              placeholder="New color"
              className={inputClass}
            />
          )}
        </div>

        <input
          name="sku"
          placeholder="SKU (TEE-M-BLK)"
          required
          className={`${inputClass} self-start`}
        />
        <input
          name="stock"
          type="number"
          min="0"
          step="1"
          placeholder="Stock"
          defaultValue={0}
          required
          className={`${inputClass} self-start`}
        />
        <button
          type="submit"
          disabled={busy}
          className="self-start bg-foreground px-4 py-2 text-sm uppercase tracking-wider text-background disabled:opacity-60"
        >
          {busy ? "Adding..." : "Add"}
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </section>
  );
}