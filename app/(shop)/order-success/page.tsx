import { Suspense } from "react";
import Link from "next/link";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function SuccessContent({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.o) ? sp.o[0] : sp.o;
  const order = raw && /^SZ-[A-Z0-9]{8}$/.test(raw) ? raw : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="mb-4 font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        Thank you!
      </h1>
      <p className="mb-2 text-sm text-muted">Your order has been placed.</p>
      {order && (
        <p className="mb-6 text-lg font-medium tracking-wider">
          Order ID: {order}
        </p>
      )}
      <p className="mb-8 text-sm text-muted">
        Please save your Order ID and the phone number you used. You will need
        both to track your order. If you paid by bKash or Nagad, we will
        confirm your order after verifying the payment.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {order && (
          <Link
            href={`/track-order?o=${order}`}
            className="inline-block bg-foreground px-8 py-3 text-sm uppercase tracking-wider text-background"
          >
            Track order
          </Link>
        )}
        <Link
          href="/shop"
          className="inline-block border border-foreground px-8 py-3 text-sm uppercase tracking-wider"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <SuccessContent searchParams={searchParams} />
    </Suspense>
  );
}