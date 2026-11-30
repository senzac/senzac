import Stars from "@/components/Stars";
import ReviewForm from "@/components/ReviewForm";

export type ReviewItem = {
  id: string;
  name: string;
  rating: number;
  comment: string | null;
  is_verified: boolean;
  created_at: string;
};

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
  });
}

export default function ProductReviews({
  productId,
  reviews,
}: {
  productId: string;
  reviews: ReviewItem[];
}) {
  const count = reviews.length;
  const avg = count
    ? reviews.reduce((s, r) => s + r.rating, 0) / count
    : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({
    n,
    c: reviews.filter((r) => r.rating === n).length,
  }));

  return (
    <section id="reviews" className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <h2 className="mb-8 font-brand text-3xl font-semibold uppercase tracking-[0.1em] md:text-4xl">
        Reviews
      </h2>

      <div className="grid gap-10 md:grid-cols-[320px_1fr]">
        <div>
          {count > 0 ? (
            <>
              <p className="text-5xl font-semibold">{avg.toFixed(1)}</p>
              <div className="mt-2">
                <Stars value={avg} size={18} />
              </div>
              <p className="mt-1 text-sm text-muted">
                Based on {count} {count === 1 ? "review" : "reviews"}
              </p>
              <ul className="mt-5 space-y-1.5">
                {dist.map((d) => (
                  <li key={d.n} className="flex items-center gap-3 text-xs">
                    <span className="w-3">{d.n}</span>
                    <span className="h-1.5 flex-1 bg-line">
                      <span
                        className="block h-1.5 bg-foreground"
                        style={{ width: `${(d.c / count) * 100}%` }}
                      />
                    </span>
                    <span className="w-5 text-right text-muted">{d.c}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-muted">No reviews yet. Be the first!</p>
          )}

          <div className="mt-6">
            <ReviewForm productId={productId} />
          </div>
        </div>

        <ul className="divide-y divide-line border-y border-line">
          {reviews.length === 0 ? (
            <li className="py-8 text-sm text-muted">
              Reviews will appear here after approval.
            </li>
          ) : (
            reviews.map((r) => (
              <li key={r.id} className="py-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Stars value={r.rating} />
                  <span className="text-sm font-medium">{r.name}</span>
                  {r.is_verified && (
                    <span className="border border-foreground px-2 py-0.5 text-[10px] uppercase tracking-[0.15em]">
                      Verified buyer
                    </span>
                  )}
                  <span className="text-xs text-muted">
                    {fmt(r.created_at)}
                  </span>
                </div>
                {r.comment && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-6">
                    {r.comment}
                  </p>
                )}
              </li>
            ))
          )}
        </ul>
      </div>
    </section>
  );
}