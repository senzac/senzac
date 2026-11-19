// Bahire (login chhara) theke keu private data dekhte/bodlate pare kina check kore
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anon || !service) {
  console.error(
    "Env missing. Run: node --env-file=.env.local scripts/rls-check.mjs"
  );
  process.exit(1);
}

let fails = 0;

function report(status, name, detail = "") {
  if (status === "FAIL") fails++;
  console.log(`${status.padEnd(11)} ${name}${detail ? "  -  " + detail : ""}`);
}

function authHeaders(key) {
  const h = { apikey: key };
  if (key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  return h;
}

async function rest(path, { key, method = "GET", body, headers = {} } = {}) {
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      ...authHeaders(key),
      "Content-Type": "application/json",
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text, range: res.headers.get("content-range") };
}

async function checkRead(table) {
  const svc = await rest(`${table}?select=*&limit=1`, {
    key: service,
    headers: { Prefer: "count=exact", Range: "0-0" },
  });
  const total = Number((svc.range || "").split("/")[1]);

  const a = await rest(`${table}?select=*&limit=1`, { key: anon });
  const leaked = Array.isArray(a.json) && a.json.length > 0;

  if (leaked) report("FAIL", `anon can READ ${table}`, "DATA LEAK");
  else if (!total) report("UNVERIFIED", table, "table empty, proof hoy ni");
  else report("PASS", `anon cannot read ${table}`, `(${total} rows ache)`);
}

async function checkInsertDenied() {
  const r = await rest("orders", {
    key: anon,
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: {
      customer_name: "security-test",
      phone: "01700000000",
      address: "test",
      district: "Dhaka",
      area: "Test",
      delivery_zone_code: "dhaka_metro",
      subtotal: 1,
      total: 1,
      payment_method: "cod",
    },
  });
  if (r.status >= 400) report("PASS", "anon cannot INSERT into orders");
  else report("FAIL", "anon can INSERT into orders", `status ${r.status}`);
}

async function checkUpdateDenied() {
  // Shudhu updated_at bodlay, tai fail hole-o khoti nei
  const r = await rest("products?id=not.is.null", {
    key: anon,
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: { updated_at: new Date().toISOString() },
  });
  const changed = Array.isArray(r.json) && r.json.length > 0;
  if (changed) report("FAIL", "anon can UPDATE products");
  else report("PASS", "anon cannot UPDATE products");
}

async function checkRpcDenied(fn, body) {
  const r = await rest(`rpc/${fn}`, { key: anon, method: "POST", body });
  if (r.status === 401 || r.status === 403 || r.status === 404) {
    report("PASS", `anon cannot call ${fn}`);
  } else if ((r.text || "").includes("NOT_ADMIN")) {
    report("PASS", `${fn}`, "call jay, kintu admin chhara reject hoy");
  } else if ((r.text || "").includes("EMPTY_ORDER")) {
    report("FAIL", `anon CAN call ${fn}`, "function anon-er jonno khola");
  } else {
    report("FAIL", `anon can call ${fn}`, `status ${r.status}`);
  }
}

async function checkStorageDenied() {
  const path = `security-test-${Date.now()}.png`;
  const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const res = await fetch(`${url}/storage/v1/object/product-images/${path}`, {
    method: "POST",
    headers: { ...authHeaders(anon), "Content-Type": "image/png" },
    body: png,
  });
  if (res.status >= 400) {
    report("PASS", "anon cannot UPLOAD to product-images");
  } else {
    report("FAIL", "anon can UPLOAD to product-images");
    await fetch(`${url}/storage/v1/object/product-images/${path}`, {
      method: "DELETE",
      headers: authHeaders(service),
    });
  }
}

console.log("\nSENZAC security check\n");

for (const t of [
  "orders",
  "order_items",
  "order_status_history",
  "coupons",
  "coupon_redemptions",
  "stock_notifications",
  "profiles",
  "wishlists",
  "rate_limits",
  "tracking_attempts",
  "size_chart_templates",
]) {
  await checkRead(t);
}

await checkInsertDenied();
await checkUpdateDenied();

const zero = "00000000-0000-0000-0000-000000000000";
await checkRpcDenied("set_order_status", {
  p_order_id: zero,
  p_status: "confirmed",
  p_note: null,
  p_payment_status: null,
});
await checkRpcDenied("admin_dashboard_stats", {});
await checkRpcDenied("admin_sales_series", { p_period: "daily" });
await checkRpcDenied("admin_customer_list", {
  p_q: "",
  p_limit: 1,
  p_offset: 0,
});
await checkRpcDenied("place_order", {
  p_user_id: null,
  p_idempotency_key: null,
  p_customer_name: "x",
  p_phone: "x",
  p_email: null,
  p_address: "x",
  p_district: "x",
  p_area: "x",
  p_zone_code: "dhaka_metro",
  p_subtotal: 0,
  p_bundle_discount: 0,
  p_coupon_code: null,
  p_coupon_discount: 0,
  p_delivery_charge: 0,
  p_total: 0,
  p_payment_method: "cod",
  p_transaction_id: null,
  p_sender_number: null,
  p_items: [],
});

await checkStorageDenied();

console.log(
  fails === 0
    ? "\nShob check PASS. FAIL nai.\n"
    : `\n${fails} ta FAIL! Upor-er FAIL line-gulo amake pathao.\n`
);
process.exit(fails === 0 ? 0 : 1);