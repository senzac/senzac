import { timingSafeEqual } from "node:crypto";
import { syncActiveShipments } from "@/lib/couriers/sync";

// Live-e timer (cron) eta chalabe. CRON_SECRET na thakle bondho.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) {
    return new Response("Cron is not configured.", { status: 503 });
  }

  const got = Buffer.from(request.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (got.length !== want.length || !timingSafeEqual(got, want)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const result = await syncActiveShipments({ limit: 100 });
  return Response.json(result);
}