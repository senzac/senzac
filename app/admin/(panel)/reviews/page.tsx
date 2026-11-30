import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ReviewsManager, { type ReviewRow } from "./ReviewsManager";

type SP = Promise<Record<string, string | string[] | undefined>>;

type Joined = { name: string };

const TABS = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "hidden", label: "Hidden" },
];

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  await connection();

  const sp = await searchParams;
  const raw = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const status = TABS.some((t) => t.id === raw) ? (raw as string) : "pending";

  const supabase = await createClient();

  const [list, products, ...counts] = await Promise.all([
    supabase
      .from("reviews")
      .select(
        "id, name, rating, comment, status, is_verified, created_at, products(name)"
      )
      .eq("status", status)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("products")
      .select("id, name")
      .eq("is_archived", false)
      .order("name"),
    ...TABS.map((t) =>
      supabase
        .from("reviews")
        .select("id", { count: "exact", head: true })
        .eq("status", t.id)
    ),
  ]);

  const rows: ReviewRow[] = (list.data ?? []).map((r) => {
    const raw = r.products as unknown as Joined | Joined[] | null;
    const p = Array.isArray(raw) ? raw[0] : raw;
    return {
      id: r.id as string,
      productName: p?.name ?? "Unknown product",
      name: r.name as string,
      rating: Number(r.rating),
      comment: (r.comment as string | null) ?? null,
      status: r.status as string,
      is_verified: r.is_verified as boolean,
      created_at: r.created_at as string,
    };
  });

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Reviews</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Customer review prothome <strong>Pending</strong> thake. Tumi
        <strong> Approve</strong> korle product page-e dekhabe. Review{" "}
        <strong>Edit</strong>, <strong>Hide</strong> ba <strong>Delete</strong>{" "}
        korte parbe, ar nijer haate review-o add korte parbe.
      </p>

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t, i) => (
          <Link
            key={t.id}
            href={`/admin/reviews?status=${t.id}`}
            className={`border px-4 py-1.5 text-sm ${
              t.id === status
                ? "border-foreground bg-foreground text-background"
                : "border-line"
            }`}
          >
            {t.label} ({counts[i].count ?? 0})
          </Link>
        ))}
      </div>

      <ReviewsManager reviews={rows} products={products.data ?? []} />
    </div>
  );
}