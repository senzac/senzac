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

type Json = Record<string, unknown> | null;

async function readBody(res: Response) {
  const text = await res.text();
  let json: Json = null;
  try {
    json = JSON.parse(text) as Json;
  } catch {
    json = null;
  }
  return { text, json };
}

// Error-e HTTP code ar Steadfast-er asol uttor dekhabe
function describe(res: Response, text: string, json: Json) {
  const parts: string[] = [`HTTP ${res.status}`];
  const msg =
    typeof json?.message === "string" ? (json.message as string).trim() : "";
  if (msg) parts.push(msg);
  if (json?.errors) parts.push(JSON.stringify(json.errors).slice(0, 300));
  if (!msg && !json?.errors) {
    const raw = (json ? JSON.stringify(json) : text).replace(/\s+/g, " ");
    parts.push(raw.slice(0, 300) || "(empty response)");
  }
  return parts.join(" - ");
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
      item_description: p.description.slice(0, 200),
      total_lot: p.quantity,
    }),
  });

  const { text, json } = await readBody(res);
  const c = json?.consignment as Record<string, unknown> | undefined;

  if (!res.ok || !c) {
    throw new Error(`Steadfast: ${describe(res, text, json)}`);
  }

  const tracking = c.tracking_code ? String(c.tracking_code) : null;
  return {
    consignmentId: String(c.consignment_id ?? ""),
    trackingCode: tracking,
    trackingUrl: tracking ? `https://steadfast.com.bd/t/${tracking}` : null,
    status: c.status ? String(c.status) : null,
  };
}

export async function checkSteadfast(): Promise<string> {
  const res = await fetch(`${BASE}/get_balance`, {
    headers: headers(),
    cache: "no-store",
  });
  const { text, json } = await readBody(res);
  if (!res.ok || !json || json.status !== 200) {
    throw new Error(`Steadfast: ${describe(res, text, json)}`);
  }
  return `Connected. Steadfast balance: Tk ${json.current_balance}`;
}