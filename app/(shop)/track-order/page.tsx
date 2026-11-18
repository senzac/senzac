import { Suspense } from "react";
import TrackOrder from "./TrackOrder";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function TrackContent({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.o) ? sp.o[0] : sp.o;
  const order = raw && /^SZ-[A-Z0-9]{8}$/.test(raw) ? raw : "";
  return <TrackOrder defaultOrder={order} />;
}

export default function TrackOrderPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <TrackContent searchParams={searchParams} />
    </Suspense>
  );
}