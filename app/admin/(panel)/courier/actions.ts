"use server";

import { requireAdmin } from "@/lib/admin";
import { COURIERS, checkCourier } from "@/lib/couriers";
import { steadfastConfigured } from "@/lib/couriers/steadfast";
import { listPathaoStores } from "@/lib/couriers/pathao-stores";

function loginReady(id: string) {
  if (id === "steadfast") return steadfastConfigured();
  return !!(
    process.env.PATHAO_CLIENT_ID &&
    process.env.PATHAO_CLIENT_SECRET &&
    process.env.PATHAO_USERNAME &&
    process.env.PATHAO_PASSWORD
  );
}

function pathaoHint() {
  const get = (k: string) => process.env[k] ?? "";
  const mask = (s: string) =>
    s.length <= 4 ? "*".repeat(s.length) : s.slice(0, 2) + "***" + s.slice(-2);

  let host = "invalid URL";
  try {
    host = new URL(get("PATHAO_BASE_URL")).host;
  } catch {
    // base url thik na
  }

  const id = get("PATHAO_CLIENT_ID");
  const secret = get("PATHAO_CLIENT_SECRET");
  const user = get("PATHAO_USERNAME");
  const pass = get("PATHAO_PASSWORD");

  return ` | Server sees: URL ${host}, client_id ${mask(id)} (${id.length} chars), secret ${secret.length} chars, username ${mask(user)} (${user.length} chars), password ${pass.length} chars`;
}

export async function testCourier(
  id: string
): Promise<{ ok?: boolean; message: string }> {
  await requireAdmin();

  const c = COURIERS.find((x) => x.id === id);
  if (!c) return { message: "Unknown courier." };
  if (!loginReady(c.id)) return { message: "Keys are missing in .env.local." };

  try {
    return { ok: true, message: await checkCourier(c.id) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Connection failed.";
    return { message: c.id === "pathao" ? msg + pathaoHint() : msg };
  }
}

export async function listStores(): Promise<{
  ok?: boolean;
  message: string;
  stores?: { id: string; name: string; address: string }[];
}> {
  await requireAdmin();

  if (!loginReady("pathao")) {
    return { message: "Pathao keys are missing in .env.local." };
  }

  try {
    const stores = await listPathaoStores();
    if (stores.length === 0) {
      return {
        ok: true,
        message: "No stores found in this Pathao account.",
        stores,
      };
    }
    return { ok: true, message: "Copy the ID of your store.", stores };
  } catch (e) {
    return {
      message: e instanceof Error ? e.message : "Could not load stores.",
    };
  }
}