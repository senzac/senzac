"use client";

import Link from "next/link";

export default function PrintToolbar({
  id,
  type,
}: {
  id: string;
  type: "invoice" | "slip";
}) {
  const tab = (active: boolean) =>
    `border px-4 py-2 text-xs uppercase tracking-wider ${
      active
        ? "border-black bg-black text-white"
        : "border-neutral-300 bg-white text-black"
    }`;

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 print:hidden">
      <Link href={`/admin/print/${id}?type=invoice`} className={tab(type === "invoice")}>
        Invoice
      </Link>
      <Link href={`/admin/print/${id}?type=slip`} className={tab(type === "slip")}>
        Packing slip
      </Link>
      <button
        type="button"
        onClick={() => window.print()}
        className="ml-auto bg-black px-6 py-2 text-xs uppercase tracking-wider text-white"
      >
        Print
      </button>
    </div>
  );
}