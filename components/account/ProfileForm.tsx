"use client";

import { useState } from "react";
import { updateProfile } from "./actions";

const inputClass =
  "w-full border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-foreground";

export default function ProfileForm({
  email,
  fullName,
  phone,
}: {
  email: string;
  fullName: string;
  phone: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await updateProfile(new FormData(e.currentTarget));
    if (res.error) setError(res.error);
    else setMessage(res.message ?? "Saved.");
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4">
      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted">
          Email
        </label>
        <input value={email} disabled className={`${inputClass} bg-background`} />
      </div>
      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted">
          Full name
        </label>
        <input
          name="full_name"
          required
          defaultValue={fullName}
          className={inputClass}
        />
      </div>
      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted">
          Mobile number
        </label>
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          defaultValue={phone}
          placeholder="01XXXXXXXXX"
          className={inputClass}
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button
        type="submit"
        disabled={busy}
        className="bg-foreground px-8 py-3 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}