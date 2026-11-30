"use client";

import { useState } from "react";
import { sendMessage } from "@/app/(shop)/message-actions";

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

export default function MessageWidget({
  whatsappUrl,
  messengerUrl,
  phone,
}: {
  whatsappUrl: string;
  messengerUrl: string;
  phone: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    setError(null);
    const res = await sendMessage({
      name: String(fd.get("name") ?? ""),
      contact: String(fd.get("contact") ?? ""),
      message: String(fd.get("message") ?? ""),
      website: String(fd.get("website") ?? ""),
    });
    if (res.error) setError(res.error);
    else {
      setDone(true);
      form.reset();
    }
    setBusy(false);
  }

  const quick = [
    whatsappUrl && { label: "WhatsApp", href: whatsappUrl, external: true },
    messengerUrl && { label: "Messenger", href: messengerUrl, external: true },
    phone && { label: "Call", href: `tel:${phone}`, external: false },
  ].filter(Boolean) as { label: string; href: string; external: boolean }[];

  return (
    <div className="fixed bottom-4 right-4 z-30">
      {open && (
        <div className="fade-in mb-3 w-[min(20rem,calc(100vw-2rem))] border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">
                Need help?
              </p>
              <p className="text-[11px] text-muted">
                Ask about sizes, orders or delivery.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className="space-y-3 p-4">
            {quick.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {quick.map((q) => (
                  <a
                    key={q.label}
                    href={q.href}
                    target={q.external ? "_blank" : undefined}
                    rel={q.external ? "noopener noreferrer" : undefined}
                    className="flex-1 border border-foreground px-3 py-2 text-center text-[11px] uppercase tracking-[0.15em] transition-colors hover:bg-foreground hover:text-background"
                  >
                    {q.label}
                  </a>
                ))}
              </div>
            )}

            {done ? (
              <p className="py-4 text-center text-sm">
                Thank you! We received your message and will reply soon.
              </p>
            ) : (
              <form onSubmit={onSubmit} className="space-y-2.5">
                <input
                  name="name"
                  required
                  maxLength={60}
                  placeholder="Your name"
                  className={inputClass}
                />
                <input
                  name="contact"
                  required
                  maxLength={120}
                  placeholder="Phone number or email"
                  className={inputClass}
                />
                <textarea
                  name="message"
                  required
                  rows={3}
                  maxLength={600}
                  placeholder="Your message"
                  className={inputClass}
                />
                <input
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden
                  className="hidden"
                />
                {error && <p className="text-xs text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-foreground py-2.5 text-[11px] uppercase tracking-[0.2em] text-background disabled:opacity-60"
                >
                  {busy ? "Sending..." : "Send message"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close messages" : "Open messages"}
        aria-expanded={open}
        className="ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-background shadow-lg transition-transform hover:scale-105"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" />
        </svg>
      </button>
    </div>
  );
}