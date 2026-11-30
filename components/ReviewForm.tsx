"use client";

import { useState } from "react";
import { submitReview } from "@/app/(shop)/products/[slug]/review-actions";

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

export default function ReviewForm({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);

    if (rating < 1) {
      setError("Please select a star rating.");
      return;
    }

    setBusy(true);
    setError(null);
    const res = await submitReview({
      productId,
      name: String(fd.get("name") ?? ""),
      rating,
      comment: String(fd.get("comment") ?? ""),
      orderNumber: String(fd.get("order") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      website: String(fd.get("website") ?? ""),
    });

    if (res.error) setError(res.error);
    else {
      setDone(res.message ?? "Thank you!");
      form.reset();
      setRating(0);
      setOpen(false);
    }
    setBusy(false);
  }

  if (done) {
    return <p className="text-sm text-green-700">{done}</p>;
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border border-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background"
      >
        Write a review
      </button>
    );
  }

  const shown = hover || rating;

  return (
    <form onSubmit={onSubmit} className="fade-in space-y-3">
      <div>
        <p className="mb-1.5 text-[11px] uppercase tracking-[0.2em]">
          Your rating *
        </p>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="p-0.5"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill={n <= shown ? "#0a0a0a" : "#d4d4d4"}
              >
                <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <input
        name="name"
        required
        maxLength={60}
        placeholder="Your name *"
        className={inputClass}
      />
      <textarea
        name="comment"
        rows={4}
        maxLength={800}
        placeholder="Your review (optional)"
        className={inputClass}
      />

      <details className="text-sm">
        <summary className="cursor-pointer text-xs uppercase tracking-[0.15em] text-muted">
          Bought this? Get a &quot;Verified buyer&quot; badge
        </summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <input
            name="order"
            maxLength={20}
            placeholder="Order ID (SZ-XXXXXXXX)"
            className={`${inputClass} uppercase`}
          />
          <input
            name="phone"
            type="tel"
            maxLength={20}
            placeholder="Phone used for the order"
            className={inputClass}
          />
        </div>
        <p className="mt-1 text-xs text-muted">
          Works for delivered orders only.
        </p>
      </details>

      <input
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="hidden"
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="bg-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-background disabled:opacity-60"
        >
          {busy ? "Sending..." : "Submit review"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="border border-line px-6 py-3 text-xs uppercase tracking-[0.2em]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}