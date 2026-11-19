import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    (h.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

function clean(key: string) {
  return key.slice(0, 200);
}

export async function isLimited(
  bucket: string,
  key: string,
  max: number,
  windowSec: number
): Promise<boolean> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - windowSec * 1000).toISOString();
  const { count } = await admin
    .from("rate_limits")
    .select("id", { count: "exact", head: true })
    .eq("bucket", bucket)
    .eq("key", clean(key))
    .gte("created_at", since);
  return (count ?? 0) >= max;
}

export async function recordHit(bucket: string, key: string) {
  const admin = createAdminClient();
  await admin.from("rate_limits").insert({ bucket, key: clean(key) });

  // Purono record majhe majhe muche felo
  if (Math.random() < 0.02) {
    await admin
      .from("rate_limits")
      .delete()
      .lt("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
  }
}

// true = allowed (hit record hoy), false = blocked
export async function allow(
  bucket: string,
  key: string,
  max: number,
  windowSec: number
): Promise<boolean> {
  if (await isLimited(bucket, key, max, windowSec)) return false;
  await recordHit(bucket, key);
  return true;
}

// Coupon code ondhokare guess kora rokhar jonno
export async function couponGate(code?: string) {
  if (!code) return { code, blocked: false, ip: "" };
  const ip = await clientIp();
  const blocked = await isLimited("coupon_fail", ip, 15, 600);
  return { code: blocked ? undefined : code, blocked, ip };
}