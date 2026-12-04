import { createAdminClient } from "@/lib/supabase/admin";
import { notifyOrderStatus } from "@/lib/order-emails";
import {
  fetchPathaoStatus,
  fetchSteadfastStatus,
  getPathaoToken,
} from "./track";
import { mapStatus } from "./status";

type Row = {
  id: string;
  order_id: string;
  provider: string;
  consignment_id: string;
  status: string | null;
};

export type SyncResult = {
  status: string | null;
  changed: boolean;
  error?: string;
};

async function syncRow(row: Row, pathaoToken?: string): Promise<SyncResult> {
  const admin = createAdminClient();

  try {
    const raw =
      row.provider === "pathao"
        ? await fetchPathaoStatus(row.consignment_id, pathaoToken)
        : await fetchSteadfastStatus(row.consignment_id);

    const m = mapStatus(row.provider, raw);
    const changed = raw !== row.status;

    if (changed) {
      await admin.from("shipment_events").insert({
        shipment_id: row.id,
        status: raw,
        message: m.note || null,
      });

      let applied = false;
      if (m.orderStatus) {
        const { data } = await admin.rpc("courier_apply_status", {
          p_order_id: row.order_id,
          p_status: m.orderStatus,
          p_note: m.note,
        });
        applied = data === true;
      }

      // Order status na bodlale-o customer-er timeline-e ekta note
      if (!applied && m.note) {
        const { data: o } = await admin
          .from("orders")
          .select("status, stock_restored")
          .eq("id", row.order_id)
          .maybeSingle();
        if (
          o &&
          !o.stock_restored &&
          !["cancelled", "payment_rejected"].includes(o.status as string)
        ) {
          await admin.from("order_status_history").insert({
            order_id: row.order_id,
            status: o.status,
            note: m.note,
          });
        }
      }

      // Boro bodlale customer-ke email
      if (
        applied &&
        m.orderStatus &&
        ["out_for_delivery", "delivered", "returned"].includes(m.orderStatus)
      ) {
        try {
          await notifyOrderStatus(row.order_id, "status", m.note);
        } catch {
          // email na gele-o sync thik thakbe
        }
      }
    }

    await admin
      .from("shipments")
      .update({
        status: raw,
        last_synced_at: new Date().toISOString(),
        is_final: m.final,
      })
      .eq("id", row.id);

    return { status: raw, changed };
  } catch (e) {
    // Bar bar chesta na korar jonno shomoy likhe rakhi
    await admin
      .from("shipments")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("id", row.id);
    return {
      status: row.status,
      changed: false,
      error: e instanceof Error ? e.message : "Sync failed",
    };
  }
}

export async function syncShipmentById(id: string): Promise<SyncResult> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("shipments")
    .select("id, order_id, provider, consignment_id, status")
    .eq("id", id)
    .maybeSingle();

  if (!data) return { status: null, changed: false, error: "Shipment not found." };
  return syncRow(data as Row);
}

export async function syncActiveShipments(opts?: { limit?: number }) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("shipments")
    .select("id, order_id, provider, consignment_id, status")
    .eq("is_final", false)
    .order("last_synced_at", { ascending: true, nullsFirst: true })
    .limit(opts?.limit ?? 50);

  const rows = (data ?? []) as Row[];
  let changed = 0;
  const errors: string[] = [];

  let pathaoToken: string | undefined;
  if (rows.some((r) => r.provider === "pathao")) {
    try {
      pathaoToken = await getPathaoToken();
    } catch (e) {
      errors.push(e instanceof Error ? e.message : "Pathao login failed");
    }
  }

  for (const row of rows) {
    if (row.provider === "pathao" && !pathaoToken) continue;
    const res = await syncRow(row, pathaoToken);
    if (res.changed) changed++;
    if (res.error) errors.push(`${row.consignment_id}: ${res.error}`);
  }

  return { checked: rows.length, changed, errors };
}