import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Image from "next/image";
import { requireStaff } from "@/lib/admin";
import { getSiteSettings } from "@/lib/site-data";
import { METHOD_LABELS, PAYMENT_LABELS } from "@/lib/order-status";
import PrintToolbar from "./PrintToolbar";

type SP = Promise<Record<string, string | string[] | undefined>>;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

async function Content({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SP;
}) {
  await connection();

  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const sp = await searchParams;
  const raw = Array.isArray(sp.type) ? sp.type[0] : sp.type;
  const type: "invoice" | "slip" = raw === "slip" ? "slip" : "invoice";

  const { supabase } = await requireStaff();

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!order) notFound();

  const [{ data: items }, { data: shipment }, site] = await Promise.all([
    supabase
      .from("order_items")
      .select("id, product_name, sku, size, color, unit_price, quantity")
      .eq("order_id", id),
    supabase
      .from("shipments")
      .select("provider, consignment_id, tracking_code")
      .eq("order_id", id)
      .maybeSingle(),
    getSiteSettings(),
  ]);

  const isCod = order.payment_method === "cod";

  return (
    <div className="mx-auto max-w-[800px] bg-white p-6 text-[13px] text-black md:p-10 print:p-0">
      <style>{`@page { size: A4; margin: 12mm; } @media print { body { background: #fff !important; } }`}</style>

      <PrintToolbar id={id} type={type} />

      {/* Header */}
      <div className="mb-8 flex items-start justify-between border-b border-black pb-5">
        <div className="flex items-center gap-3">
          <Image src="/logo/icon-black.svg" alt="" width={40} height={40} />
          <div>
            <p className="font-brand text-3xl font-semibold uppercase tracking-[0.18em]">
              SENZAC
            </p>
            <p className="text-[11px] text-neutral-600">
              Premium streetwear, Bangladesh
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold uppercase tracking-widest">
            {type === "invoice" ? "Invoice" : "Packing slip"}
          </p>
          <p className="mt-1 font-mono text-base">{order.order_number}</p>
          <p className="text-[11px] text-neutral-600">{fmt(order.created_at)}</p>
        </div>
      </div>

      {type === "slip" && (
        <div className="mb-6 border-2 border-black p-4 text-center">
          {isCod ? (
            <>
              <p className="text-[11px] uppercase tracking-[0.25em]">
                Cash on delivery - collect
              </p>
              <p className="mt-1 text-3xl font-bold">Tk {Number(order.total)}</p>
            </>
          ) : (
            <p className="text-xl font-bold uppercase tracking-[0.2em]">
              Paid - do not collect cash
            </p>
          )}
        </div>
      )}

      {/* Addresses */}
      <div className="mb-8 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-neutral-600">
            {type === "invoice" ? "Bill to / Ship to" : "Deliver to"}
          </p>
          <p className={type === "slip" ? "text-lg font-semibold" : "font-semibold"}>
            {order.customer_name}
          </p>
          <p className={type === "slip" ? "text-lg font-semibold" : ""}>
            {order.phone}
          </p>
          {order.email && type === "invoice" && <p>{order.email}</p>}
          <p className="mt-2">{order.address}</p>
          <p>
            {order.area}, {order.district}
          </p>
        </div>

        <div className="sm:text-right">
          {type === "invoice" ? (
            <>
              <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-neutral-600">
                Payment
              </p>
              <p className="font-semibold">
                {METHOD_LABELS[order.payment_method] ?? order.payment_method}
              </p>
              <p>
                {PAYMENT_LABELS[order.payment_status] ?? order.payment_status}
              </p>
              {order.transaction_id && (
                <p className="font-mono text-xs">TrxID: {order.transaction_id}</p>
              )}
            </>
          ) : (
            <>
              <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-neutral-600">
                Courier
              </p>
              {shipment ? (
                <>
                  <p className="font-semibold">
                    {shipment.provider === "pathao" ? "Pathao" : "Steadfast"}
                  </p>
                  <p className="font-mono text-xs">
                    {shipment.tracking_code ?? shipment.consignment_id}
                  </p>
                </>
              ) : (
                <p className="text-neutral-600">Not sent yet</p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Items */}
      <table className="mb-6 w-full text-left">
        <thead>
          <tr className="border-y border-black text-[11px] uppercase tracking-wider">
            <th className="py-2">Item</th>
            {type === "invoice" && <th className="py-2">SKU</th>}
            <th className="py-2 text-center">Qty</th>
            {type === "invoice" && (
              <>
                <th className="py-2 text-right">Price</th>
                <th className="py-2 text-right">Total</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {(items ?? []).map((i) => (
            <tr key={i.id} className="border-b border-neutral-300">
              <td className="py-2.5">
                <p className="font-medium">{i.product_name}</p>
                <p className="text-xs text-neutral-600">
                  {i.color} / {i.size}
                </p>
              </td>
              {type === "invoice" && (
                <td className="py-2.5 font-mono text-xs">{i.sku}</td>
              )}
              <td
                className={`py-2.5 text-center ${
                  type === "slip" ? "text-lg font-bold" : ""
                }`}
              >
                {i.quantity}
              </td>
              {type === "invoice" && (
                <>
                  <td className="py-2.5 text-right">
                    Tk {Number(i.unit_price)}
                  </td>
                  <td className="py-2.5 text-right">
                    Tk {Number(i.unit_price) * Number(i.quantity)}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {type === "invoice" && (
        <dl className="ml-auto mb-8 max-w-xs space-y-1">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>Tk {Number(order.subtotal)}</dd>
          </div>
          {Number(order.bundle_discount) > 0 && (
            <div className="flex justify-between">
              <dt>Bundle discount</dt>
              <dd>-Tk {Number(order.bundle_discount)}</dd>
            </div>
          )}
          {Number(order.coupon_discount) > 0 && (
            <div className="flex justify-between">
              <dt>Coupon ({order.coupon_code})</dt>
              <dd>-Tk {Number(order.coupon_discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd>Tk {Number(order.delivery_charge)}</dd>
          </div>
          <div className="flex justify-between border-t border-black pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd>Tk {Number(order.total)}</dd>
          </div>
        </dl>
      )}

      <div className="border-t border-neutral-300 pt-4 text-center text-[11px] text-neutral-600">
        <p>Thank you for shopping with SENZAC.</p>
        {(site.contact.phone || site.contact.email) && (
          <p>
            {site.contact.phone}
            {site.contact.phone && site.contact.email && " | "}
            {site.contact.email}
          </p>
        )}
      </div>
    </div>
  );
}

export default function PrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SP;
}) {
  return (
    <main className="min-h-screen bg-neutral-100 px-3 py-6 print:bg-white print:p-0">
      <Suspense fallback={<div className="p-10 text-sm">Loading...</div>}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}