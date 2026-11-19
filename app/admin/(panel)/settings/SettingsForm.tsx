"use client";

import { useState } from "react";
import type { SiteSettings } from "@/lib/site-settings";
import { saveSiteSettings } from "./actions";

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm">{label}</label>
      {children}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 border border-line bg-white p-5">
      <h2 className="text-sm font-medium uppercase tracking-wider">{title}</h2>
      {children}
    </section>
  );
}

export default function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await saveSiteSettings(new FormData(e.currentTarget));
    if (res.error) setError(res.error);
    else setSaved(true);
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-6">
      <Section title="Contact information">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone">
            <input
              name="contact_phone"
              defaultValue={settings.contact.phone}
              placeholder="01XXXXXXXXX"
              className={inputClass}
            />
          </Field>
          <Field label="Email">
            <input
              name="contact_email"
              type="email"
              defaultValue={settings.contact.email}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Address">
          <input
            name="contact_address"
            defaultValue={settings.contact.address}
            className={inputClass}
          />
        </Field>
        <Field label="Support hours">
          <input
            name="contact_hours"
            defaultValue={settings.contact.hours}
            placeholder="Sat - Thu, 10am - 8pm"
            className={inputClass}
          />
        </Field>
      </Section>

      <Section title="Social media links">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Instagram">
            <input
              name="social_instagram"
              defaultValue={settings.social.instagram}
              placeholder="https://instagram.com/..."
              className={inputClass}
            />
          </Field>
          <Field label="Facebook">
            <input
              name="social_facebook"
              defaultValue={settings.social.facebook}
              placeholder="https://facebook.com/..."
              className={inputClass}
            />
          </Field>
          <Field label="TikTok">
            <input
              name="social_tiktok"
              defaultValue={settings.social.tiktok}
              className={inputClass}
            />
          </Field>
          <Field label="YouTube">
            <input
              name="social_youtube"
              defaultValue={settings.social.youtube}
              className={inputClass}
            />
          </Field>
        </div>
        <p className="text-xs text-muted">
          Khali rakhle footer-e oi link dekhabe na.
        </p>
      </Section>

      <Section title="Homepage brand story">
        <Field label="Heading">
          <input
            name="brand_title"
            defaultValue={settings.brand.title}
            className={inputClass}
          />
        </Field>
        <Field label="Text">
          <textarea
            name="brand_text"
            rows={5}
            defaultValue={settings.brand.text}
            className={inputClass}
          />
        </Field>
      </Section>

      <Section title="Pages (footer link-er page)">
        <p className="text-xs text-muted">
          Plain text likho. Khali line diye paragraph alada koro. Khali rakhle
          page-e &quot;coming soon&quot; dekhabe. Policy publish korar age nijer
          business-er niyom onujayi likho.
        </p>
        <Field label="About SENZAC">
          <textarea
            name="page_about"
            rows={6}
            defaultValue={settings.pages.about}
            className={inputClass}
          />
        </Field>
        <Field label="Shipping Policy">
          <textarea
            name="page_shipping"
            rows={6}
            defaultValue={settings.pages.shipping}
            className={inputClass}
          />
        </Field>
        <Field label="Return and Refund Policy">
          <textarea
            name="page_returns"
            rows={6}
            defaultValue={settings.pages.returns}
            className={inputClass}
          />
        </Field>
        <Field label="Privacy Policy">
          <textarea
            name="page_privacy"
            rows={6}
            defaultValue={settings.pages.privacy}
            className={inputClass}
          />
        </Field>
        <Field label="Terms and Conditions">
          <textarea
            name="page_terms"
            rows={6}
            defaultValue={settings.pages.terms}
            className={inputClass}
          />
        </Field>
      </Section>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-700">Save hoyeche.</p>}

      <button
        type="submit"
        disabled={busy}
        className="bg-foreground px-8 py-3 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}