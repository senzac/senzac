"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createStaff, setStaffRole } from "./actions";

export type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
  lastSignIn: string | null;
};

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function CreateForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await createStaff(new FormData(form));
    if (res.error) setError(res.error);
    else {
      setMessage(res.message ?? "Done.");
      form.reset();
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mb-10 max-w-xl space-y-3 border border-line bg-white p-5"
    >
      <h2 className="text-sm font-medium uppercase tracking-wider">
        Add a team member
      </h2>
      <input name="name" required placeholder="Name" className={inputClass} />
      <input
        name="email"
        type="email"
        required
        placeholder="Email"
        className={inputClass}
      />
      <input
        name="password"
        type="text"
        required
        minLength={8}
        placeholder="Password (min 8 characters)"
        className={inputClass}
        autoComplete="off"
      />
      <select name="role" defaultValue="staff" className={inputClass}>
        <option value="staff">Staff (orders, customers, messages, inventory)</option>
        <option value="admin">Admin (full access)</option>
      </select>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button
        type="submit"
        disabled={busy}
        className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Creating..." : "Create account"}
      </button>
    </form>
  );
}

function Row({ row, isMe }: { row: StaffRow; isMe: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(role: "staff" | "admin" | "customer") {
    const text =
      role === "customer"
        ? `Remove admin access for ${row.email}?`
        : `Make ${row.email} ${role === "admin" ? "an Admin" : "Staff"}?`;
    if (!window.confirm(text)) return;
    setBusy(true);
    setError(null);
    const res = await setStaffRole(row.id, role);
    if (res.error) setError(res.error);
    else router.refresh();
    setBusy(false);
  }

  return (
    <tr className="border-b border-line last:border-0">
      <td className="p-3">
        <p className="font-medium">
          {row.name || "-"} {isMe && <span className="text-xs text-muted">(you)</span>}
        </p>
        <p className="text-xs text-muted">{row.email}</p>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </td>
      <td className="p-3">
        <span className="border border-line px-2 py-0.5 text-[10px] uppercase tracking-wider">
          {row.role}
        </span>
      </td>
      <td className="p-3 text-xs text-muted">
        {row.lastSignIn ? fmt(row.lastSignIn) : "Never"}
      </td>
      <td className="space-x-3 p-3 text-right">
        {!isMe && (
          <>
            {row.role === "staff" ? (
              <button type="button" disabled={busy} onClick={() => change("admin")} className="underline">
                Make admin
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={() => change("staff")} className="underline">
                Make staff
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => change("customer")}
              className="text-red-600 underline"
            >
              Remove access
            </button>
          </>
        )}
      </td>
    </tr>
  );
}

export default function StaffManager({
  rows,
  myId,
}: {
  rows: StaffRow[];
  myId: string;
}) {
  return (
    <div>
      <CreateForm />

      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs uppercase text-muted">
            <tr>
              <th className="p-3">Person</th>
              <th className="p-3">Role</th>
              <th className="p-3">Last login</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Row key={r.id + r.role} row={r} isMe={r.id === myId} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}