import type { ParcelInput, ParcelResult } from "./types";

const BASE = "https://portal.packzy.com/api/v1";

export function steadfastConfigured() {
  return !!(process.env.STEADFAST_API_KEY && process.env.STEADFAST_SECRET_KEY);
}

function headers() {
  return {
    "Api-Key": process.env.STEADFAST_API_KEY as string,
    "Secret-Key": process.env.STEADFAST_SECRET_KEY as string,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

export async function createSteadfastOrder(
  p: ParcelInput
): Promise<ParcelResult> {
  const res = await fetch(`${BASE}/create_order`, {
    method: "POST",
    headers: headers(),
    cache: "no-store",
    body: JSON.stringify({
      invoice: p.invoice,
      recipient_name: p.name.slice(0, 100),
      recipient_phone: p.phone,
      recipient_address: p.address.slice(0, 250),
      cod_amount: Math.round(p.codAmount),
      note: p.note.slice(0, 200),
    }),
  });

  const json = await res.json().catch(() => null);

  if (!res.ok || !json || json.status !== 200 || !json.consignment) {
    const details = json?.errors
      ? " " + JSON.stringify(json.errors).slice(0, 300)
      : "";
    throw new Error(
      `Steadfast: ${json?.message ?? res.statusText ?? "request failed"}${details}`
    );
  }

  const c = json.consignment;
  return {
    consignmentId: String(c.consignment_id),
    trackingCode: c.tracking_code ? String(c.tracking_code) : null,
    trackingUrl: c.tracking_code
      ? `https://steadfast.com.bd/t/${c.tracking_code}`
      : null,
    status: c.status ? String(c.status) : null,
  };
}

export async function checkSteadfast(): Promise<string> {
  const res = await fetch(`${BASE}/get_balance`, {
    headers: headers(),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.status !== 200) {
    throw new Error(
      `Steadfast: ${json?.message ?? "could not connect. Check your keys."}`
    );
  }
  return `Connected. Steadfast balance: Tk ${json.current_balance}`;
}