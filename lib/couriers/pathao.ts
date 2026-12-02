import type { ParcelInput, ParcelResult } from "./types";

const base = () =>
  (process.env.PATHAO_BASE_URL || "https://api-hermes.pathao.com").replace(
    /\/$/,
    ""
  );

export function pathaoConfigured() {
  return !!(
    process.env.PATHAO_CLIENT_ID &&
    process.env.PATHAO_CLIENT_SECRET &&
    process.env.PATHAO_USERNAME &&
    process.env.PATHAO_PASSWORD &&
    process.env.PATHAO_STORE_ID
  );
}

async function getToken(): Promise<string> {
  const res = await fetch(`${base()}/aladdin/api/v1/issue-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      client_id: process.env.PATHAO_CLIENT_ID,
      client_secret: process.env.PATHAO_CLIENT_SECRET,
      username: process.env.PATHAO_USERNAME,
      password: process.env.PATHAO_PASSWORD,
      grant_type: "password",
    }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.access_token) {
    throw new Error(
      `Pathao login failed: ${json?.message ?? res.statusText ?? "check your keys"}`
    );
  }
  return json.access_token as string;
}

async function apiGet(path: string, token: string) {
  const res = await fetch(`${base()}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
  });
  return res.json().catch(() => null);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

const CITY_ALIAS: Record<string, string> = {
  chattogram: "chittagong",
  barishal: "barisal",
  bogura: "bogra",
  cumilla: "comilla",
  jashore: "jessore",
};

// Amader district/area-r sathe Pathao-r city/zone milano (na mille address dhore nibe)
async function locate(token: string, district: string, area: string) {
  try {
    const cities = await apiGet("/aladdin/api/v1/city-list", token);
    const cityList: { city_id: number; city_name: string }[] =
      cities?.data?.data ?? [];
    const wanted = CITY_ALIAS[norm(district)] ?? norm(district);
    const city = cityList.find((c) => norm(c.city_name) === wanted);
    if (!city) return {};

    const zones = await apiGet(
      `/aladdin/api/v1/cities/${city.city_id}/zone-list`,
      token
    );
    const zoneList: { zone_id: number; zone_name: string }[] =
      zones?.data?.data ?? [];
    const a = norm(area);
    const zone =
      zoneList.find((z) => norm(z.zone_name) === a) ??
      zoneList.find(
        (z) => a && (norm(z.zone_name).includes(a) || a.includes(norm(z.zone_name)))
      );

    return { cityId: city.city_id, zoneId: zone?.zone_id };
  } catch {
    return {};
  }
}

export async function createPathaoOrder(p: ParcelInput): Promise<ParcelResult> {
  const token = await getToken();
  const where = await locate(token, p.district, p.area);

  const body: Record<string, unknown> = {
    store_id: Number(process.env.PATHAO_STORE_ID),
    merchant_order_id: p.invoice,
    recipient_name: p.name.slice(0, 100),
    recipient_phone: p.phone,
    recipient_address: p.address.slice(0, 250),
    delivery_type: 48,
    item_type: 2,
    special_instruction: p.note.slice(0, 200),
    item_quantity: p.quantity,
    item_weight: p.weight,
    item_description: p.description.slice(0, 200),
    amount_to_collect: Math.round(p.codAmount),
  };
  if (where.cityId) body.recipient_city = where.cityId;
  if (where.zoneId) body.recipient_zone = where.zoneId;

  const res = await fetch(`${base()}/aladdin/api/v1/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    cache: "no-store",
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);

  if (!res.ok || !json?.data?.consignment_id) {
    const errs = json?.errors
      ? ": " + Object.values(json.errors).flat().join(", ").slice(0, 300)
      : "";
    throw new Error(
      `Pathao: ${json?.message ?? res.statusText ?? "request failed"}${errs}`
    );
  }

  return {
    consignmentId: String(json.data.consignment_id),
    trackingCode: null,
    trackingUrl: null,
    status: json.data.order_status ? String(json.data.order_status) : null,
  };
}

export async function checkPathao(): Promise<string> {
  await getToken();
  return "Connected. Pathao login is OK.";
}