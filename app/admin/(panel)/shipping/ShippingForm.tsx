"use client";

import { useState } from "react";
import { updateZone } from "./actions";

export type ZoneItem = {
  id: string;
  code: string;
  name: string;
  charge: number;
  is_active: boolean;
};

function ZoneRow({ zone }: { zone: ZoneItem }) {
  const [charge, setCharge] = useState(String(zone.charge));
  const [active, setActive] = useState(zone.is_active);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);
    setError(null);
    const res = await updateZone(zone.id, Number(charge), active);
    if (res.error) setError(res.error);
    else setMessage("Save hoyeche.");
    setBusy(false);
  }

  return (
    <tr className="border-b border-line last:border-0">
      <td className="p-3 font-medium">{zone.name}</td>
      <td className="p-3">
        <div className="flex items-center gap-2">
          <span className="text-muted">Tk</span>
          <input
            type="number"
            min="0"
            step="1"
            value={charge}
            onChange={(e) => {
              setCharge(e.target.value);
              setMessage(null);
            }}
            className="w-24 border border-line bg-white px-2 py-1.5 text-sm"
          />
        </div>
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
        {message && <span className="ml-3 text-green-700">{message}</span>}
        {error && <span className="ml-3 text-red-600">{error}</span>}
      </td>
    </tr>
  );
}

export default function ShippingForm({ zones }: { zones: ZoneItem[] }) {
  return (
    <div className="max-w-3xl overflow-x-auto border border-line bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs uppercase text-muted">
          <tr>
            <th className="p-3">Zone</th>
            <th className="p-3">Delivery charge</th>
            <th className="p-3">Active</th>
            <th className="p-3"></th>
          </tr>
        </thead>
        <tbody>
          {zones.map((z) => (
            <ZoneRow key={z.id} zone={z} />
          ))}
        </tbody>
      </table>
    </div>
  );
}