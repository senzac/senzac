"use client";

import { useState } from "react";
import type { Marketing } from "@/lib/marketing-types";
import { saveMarketing } from "./actions";

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function Card({
  title,
  help,
  children,
}: {
  title: string;
  help: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border border-line bg-white p-5">
      <div>
        <h2 className="text-sm font-medium uppercase tracking-wider">{title}</h2>
        <p className="mt-1 text-xs text-muted">{help}</p>
      </div>
      {children}
    </section>
  );
}

export default function MarketingForm({ initial }: { initial: Marketing }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await saveMarketing(new FormData(e.currentTarget));
    if (res.error) setError(res.error);
    else setSaved(true);
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-5">
      <Card
        title="Facebook (Meta) Pixel"
        help="Facebook/Instagram ad-er jonno. Meta Events Manager > Data sources > tomar Pixel > Pixel ID (shudhu number)."
      >
        <input
          name="metaPixel"
          defaultValue={initial.metaPixel}
          placeholder="123456789012345"
          className={inputClass}
        />
      </Card>

      <Card
        title="Google Analytics 4"
        help="Visitor ar bikri dekhar jonno. Analytics > Admin > Data streams > Measurement ID (G- diye shuru)."
      >
        <input
          name="ga4"
          defaultValue={initial.ga4}
          placeholder="G-XXXXXXXXXX"
          className={inputClass}
        />
      </Card>

      <Card
        title="Google Ads conversion"
        help="Google Ads-e bikri (Purchase) count korar jonno. Google Ads > Goals > Conversions > Website > Tag setup-e dekhabe: AW-123456789/AbCdEfGhIj. Prothom ongsho ID, shesh ongsho label."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            name="adsId"
            defaultValue={initial.adsId}
            placeholder="AW-123456789"
            className={inputClass}
          />
          <input
            name="adsLabel"
            defaultValue={initial.adsLabel}
            placeholder="Conversion label (AbCdEfGhIj)"
            className={inputClass}
          />
        </div>
      </Card>

      <Card
        title="Google Tag Manager (optional)"
        help="Shob tag Tag Manager diye chalate chaile. GTM dile upore GA4 ID ekshathe dio na, nahole ekoi visit duibar count hobe."
      >
        <input
          name="gtm"
          defaultValue={initial.gtm}
          placeholder="GTM-XXXXXXX"
          className={inputClass}
        />
      </Card>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && (
        <p className="text-sm text-green-700">
          Saved. Notun ID live site-e 1-2 minute-er moddhe kaj korbe.
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="bg-foreground px-8 py-3 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save"}
      </button>
    </form>
  );
}