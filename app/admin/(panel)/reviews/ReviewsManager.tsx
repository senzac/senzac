"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Stars from "@/components/Stars";
import {
  setReviewStatus,
  updateReview,
  deleteReview,
  addReview,
} from "./actions";

export type ReviewRow = {
  id: string;
  productName: string;
  name: string;
  rating: number;
  comment: string | null;
  status: string;
  is_verified: boolean;
  created_at: string;
};

type Option = { id: string; name: string };

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
  });
}

function ReviewCard({ r }: { r: ReviewRow }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(r.name);
  const [rating, setRating] = useState(String(r.rating));
  const [comment, setComment] = useState(r.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<{ error?: string }>) {
    setBusy(true);
    setError(null);
    const res = await fn();
    if (res.error) setError(res.error);
    else {
      setEditing(false);
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Stars value={r.rating} />
        <span className="font-medium">{r.name}</span>
        {r.is_verified && (
          <span className="border border-foreground px-2 py-0.5 text-[10px] uppercase tracking-[0.15em]">
            Verified buyer
          </span>
        )}
        <span className="text-xs text-muted">{fmt(r.created_at)}</span>
        <span className="ml-auto text-xs text-muted">{r.productName}</span>
      </div>

      {editing ? (
        <div className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-[1fr_120px]">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              placeholder="Name"
            />
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className={inputClass}
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className={inputClass}
            placeholder="Review text"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(() =>
                  updateReview(r.id, { name, rating: Number(rating), comment })
                )
              }
              className="underline"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="underline"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          {r.comment && (
            <p className="whitespace-pre-line text-sm leading-6">{r.comment}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {r.status !== "approved" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => setReviewStatus(r.id, "approved"))}
                className="underline"
              >
                Approve
              </button>
            )}
            {r.status !== "hidden" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => setReviewStatus(r.id, "hidden"))}
                className="underline"
              >
                Hide
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="underline"
            >
              Edit
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Delete this review?")) {
                  run(() => deleteReview(r.id));
                }
              }}
              className="text-red-600 underline"
            >
              Delete
            </button>
          </div>
        </>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </li>
  );
}

function AddReviewForm({ products }: { products: Option[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    setError(null);
    setDone(false);
    const res = await addReview({
      productId: String(fd.get("product") ?? ""),
      name: String(fd.get("name") ?? ""),
      rating: Number(fd.get("rating")),
      comment: String(fd.get("comment") ?? ""),
    });
    if (res.error) setError(res.error);
    else {
      setDone(true);
      form.reset();
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <details className="mb-8 max-w-2xl border border-line bg-white">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium uppercase tracking-wider">
        Add a review manually
      </summary>
      <form onSubmit={onSubmit} className="space-y-3 border-t border-line p-4">
        <select name="product" required className={inputClass} defaultValue="">
          <option value="">Select product</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <input
            name="name"
            required
            placeholder="Reviewer name"
            className={inputClass}
          />
          <select name="rating" defaultValue="5" className={inputClass}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} star{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </div>
        <textarea
          name="comment"
          rows={3}
          placeholder="Review text"
          className={inputClass}
        />
        <p className="text-xs text-muted">
          Ei review shorasori &quot;Approved&quot; hoye shop-e dekhabe. Shudhu
          asol customer-er feedback-i add koro.
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {done && <p className="text-sm text-green-700">Review added.</p>}
        <button
          type="submit"
          disabled={busy}
          className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
        >
          {busy ? "Saving..." : "Add review"}
        </button>
      </form>
    </details>
  );
}

export default function ReviewsManager({
  reviews,
  products,
}: {
  reviews: ReviewRow[];
  products: Option[];
}) {
  return (
    <div>
      <AddReviewForm products={products} />

      {reviews.length === 0 ? (
        <p className="text-sm text-muted">No reviews here.</p>
      ) : (
        <ul className="max-w-3xl divide-y divide-line border border-line bg-white">
          {reviews.map((r) => (
            <ReviewCard key={r.id + r.status + r.rating + r.name} r={r} />
          ))}
        </ul>
      )}
    </div>
  );
}