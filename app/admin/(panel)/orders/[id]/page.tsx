import { after, connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { COURIERS, configuredCouriers } from "@/lib/couriers";
import { syncShipmentById } from "@/lib/couriers/sync";
import { parseCourierDefaults } from "@/lib/courier-settings";
import {
  STATUS_LABELS,
  PAYMENT_LABELS,
  METHOD_LABELS,
} from "@/lib/order-status";
import OrderControls from "./OrderControls";
import CourierPanel, {
  type ShipmentInfo,
  type ShipmentEvent,
} from "./CourierPanel";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { supabase, role } = await requireStaff();

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!order) notFound();

  const { data: items } = await supabase
    .from("order_items")
    .select("id, product_name, sku, size, color, unit_price, quantity, image_url")
    .eq("order_id", id);

  const { data: history } = await supabase
    .from("order_status_history")
    .select("id, status, note, created_at")
    .eq("order_id", id)
    .order("created_at", { ascending: true });

  const { data: shipment } = await supabase
    .from("shipments")
    .select(
      "id, provider, consignment_id, tracking_code, tracking_url, cod_amount, created_at, status, is_final, last_synced_at"
    )
    .eq("order_id", id)
    .maybeSingle();

  let events: ShipmentEvent[] = [];
  if (shipment) {
    const { data: ev } = await supabase
      .from("shipment_events")
      .select("id, status, message, created_at")
      .eq("shipment_id", shipment.id)
      .order("created_at", { ascending: false })
      .limit(20);
    events = (ev ?? []) as ShipmentEvent[];

    // 10 minute-er beshi purono hole background-e courier theke status ene rakhi
    const last = shipment.last_synced_at
      ? new Date(shipment.last_synced_at as string).getTime()
      : 0;
    if (!shipment.is_final && Date.now() - last > 10 * 60 * 1000) {
      const shipmentId = shipment.id as string;
      after(async () => {
        await syncShipmentById(shipmentId);
      });
    }
  }

  const { data: setting } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "courier")
    .maybeSingle();
  const defaults = parseCourierDefaults(setting?.value);

  const closed = ["cancelled", "payment_rejected", "delivered", "returned"].includes(
    order.status
  );
  const unpaid =
    order.payment_method !== "cod" && order.payment_status !== "paid";
  const blockedReason = closed
    ? "This order is closed."
    : unpaid
    ? "Approve the payment first, then you can send it to a courier."
    : null;

  const providers = configuredCouriers().map((c) => ({
    id: c as string,
    label: COURIERS.find((x) => x.id === c)?.label ?? c,
  }));

  return (
    <div className="max-w-4xl">
      <Link
        href="/admin/orders"
        className="mb-4 inline-block text-sm text-muted hover:text-foreground"
      >
        &larr; Back to orders
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-semibold">{order.order_number}</h1>
        <span className="border border-line bg-white px-3 py-1 text-xs uppercase tracking-wider">
          {STATUS_LABELS[order.status] ?? order.status}
        </span>
        <span className="text-xs text-muted">{fmt(order.created_at)}</span>
        <span className="ml-auto flex gap-2">
          <a
            href={`/admin/print/${id}?type=invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-line bg-white px-4 py-1.5 text-[11px] uppercase tracking-wider hover:bg-foreground hover:text-background"
          >
            Invoice
          </a>
          <a
            href={`/admin/print/${id}?type=slip`}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-line bg-white px-4 py-1.5 text-[11px] uppercase tracking-wider hover:bg-foreground hover:text-background"
          >
            Packing slip
          </a>
        </span>
      </div>

      <div className="mb-8 grid gap-6 md:grid-cols-2">
        <section className="border border-line bg-white p-5 text-sm">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
            Customer
          </h2>
          <p className="font-medium">{order.customer_name}</p>
          <p>{order.phone}</p>
          {order.email && <p>{order.email}</p>}
          <p className="mt-3">{order.address}</p>
          <p>
            {order.area}, {order.district}
          </p>
        </section>

        <section className="border border-line bg-white p-5 text-sm">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
            Payment
          </h2>
          <p className="font-medium">
            {METHOD_LABELS[order.payment_method] ?? order.payment_method}
          </p>
          <p>
            Status:{" "}
            {PAYMENT_LABELS[order.payment_status] ?? order.payment_status}
          </p>
          {order.transaction_id && (
            <p className="mt-3">
              Transaction ID:{" "}
              <span className="font-mono font-medium">{order.transaction_id}</span>
            </p>
          )}
          {order.payment_sender_number && (
            <p>Paid from: {order.payment_sender_number}</p>
          )}
          <p className="mt-3 text-muted">
            Expected amount:{" "}
            <span className="font-medium text-foreground">
              Tk {Number(order.total)}
            </span>
          </p>
        </section>
      </div>

      <section className="mb-8 overflow-x-auto border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs uppercase text-muted">
            <tr>
              <th className="p-3">Item</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Price</th>
              <th className="p-3">Qty</th>
              <th className="p-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {(items ?? []).map((i) => (
              <tr key={i.id} className="border-b border-line last:border-0">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    {i.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={i.image_url}
                        alt=""
                        className="h-14 w-11 object-cover"
                      />
                    )}
                    <div>
                      <p className="font-medium">{i.product_name}</p>
                      <p className="text-xs text-muted">
                        {i.color} / {i.size}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-xs">{i.sku}</td>
                <td className="p-3">Tk {Number(i.unit_price)}</td>
                <td className="p-3">{i.quantity}</td>
                <td className="p-3 text-right">
                  Tk {Number(i.unit_price) * Number(i.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto max-w-xs space-y-1 border-t border-line p-4 text-sm">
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
          <div className="flex justify-between border-t border-line pt-2 font-semibold">
            <dt>Total</dt>
            <dd>Tk {Number(order.total)}</dd>
          </div>
        </dl>
      </section>

      <div className="mb-8">
        <CourierPanel
          orderId={id}
          shipment={(shipment as ShipmentInfo) ?? null}
          events={events}
          providers={providers}
          blockedReason={blockedReason}
          codAmount={order.payment_method === "cod" ? Number(order.total) : 0}
          alreadyShipped={order.status === "shipped"}
          defaults={defaults}
        />
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider">
            Manage order
          </h2>
          <OrderControls
            orderId={id}
            status={order.status}
            paymentStatus={order.payment_status}
            method={order.payment_method}
            canDelete={role === "admin"}
          />
        </div>

        <div>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider">
            History
          </h2>
          <ul className="space-y-3 border-l border-line pl-4 text-sm">
            {(history ?? []).map((h) => (
              <li key={h.id}>
                <p className="font-medium">
                  {STATUS_LABELS[h.status] ?? h.status}
                </p>
                {h.note && <p className="text-muted">{h.note}</p>}
                <p className="text-xs text-muted">{fmt(h.created_at)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}