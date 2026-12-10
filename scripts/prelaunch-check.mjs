import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.log("Run: node --env-file=.env.local scripts/prelaunch-check.mjs");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

let fails = 0;
let warns = 0;
const ok = (m) => console.log("PASS  " + m);
const warn = (m) => (warns++, console.log("WARN  " + m));
const fail = (m) => (fails++, console.log("FAIL  " + m));
const s = (v) => (typeof v === "string" ? v.trim() : "");

console.log("== Environment ==");
const site = process.env.NEXT_PUBLIC_SITE_URL || "";
if (!site || site.includes("localhost")) {
  warn("NEXT_PUBLIC_SITE_URL is localhost. Set the real domain on the hosting.");
} else ok("NEXT_PUBLIC_SITE_URL = " + site);
if (!process.env.RESEND_API_KEY) fail("RESEND_API_KEY missing");
else ok("RESEND_API_KEY set");
if ((process.env.EMAIL_FROM || "").includes("resend.dev")) {
  warn("EMAIL_FROM is onboarding@resend.dev. It only emails you. Verify your domain on Resend first.");
} else ok("EMAIL_FROM = " + (process.env.EMAIL_FROM || "(empty)"));

console.log("\n== Products ==");
const { data: products } = await db
  .from("products")
  .select("id, name, price, description, front_image_url, back_image_url, is_active")
  .eq("is_archived", false);
const active = (products ?? []).filter((p) => p.is_active);
if (active.length === 0) fail("No active products");
else ok(active.length + " active product(s)");

const { data: variants } = await db
  .from("product_variants")
  .select("product_id, stock, is_active");

for (const p of active) {
  const mine = (variants ?? []).filter((v) => v.product_id === p.id && v.is_active);
  const issues = [];
  if (!p.front_image_url) issues.push("no front image");
  if (!p.back_image_url) issues.push("no back image");
  if (!s(p.description)) issues.push("no description");
  if (!(Number(p.price) > 0)) issues.push("price is 0");
  if (mine.length === 0) issues.push("no sizes/colors");
  else if (!mine.some((v) => v.stock > 0)) issues.push("all sold out");
  if (issues.length) warn(`${p.name}: ${issues.join(", ")}`);
}

console.log("\n== Image sizes (big images make the site slow) ==");
let big = 0;
let checked = 0;
for (const p of active.slice(0, 60)) {
  for (const u of [p.front_image_url, p.back_image_url]) {
    if (!u) continue;
    try {
      const res = await fetch(u, { method: "HEAD" });
      const kb = Number(res.headers.get("content-length") || 0) / 1024;
      checked++;
      if (kb > 1200) {
        big++;
        warn(`${p.name}: ${Math.round(kb)} KB image (re-upload it after the auto-compress patch)`);
      }
    } catch {
      // skip
    }
  }
}
if (checked && big === 0) ok(`${checked} image(s) checked, all under 1.2 MB`);

console.log("\n== Banners and collections ==");
const { data: banners } = await db
  .from("banners")
  .select("is_active, mobile_image_url")
  .eq("is_active", true);
if (!banners?.length) fail("No active banner");
else {
  ok(banners.length + " active banner(s)");
  const noMobile = banners.filter((b) => !b.mobile_image_url).length;
  if (noMobile) warn(noMobile + " banner(s) have no mobile image (phones use the wide one)");
}
const { data: cols } = await db
  .from("collections")
  .select("name, image_url")
  .eq("is_active", true);
if (!cols?.length) warn("No active collection");
else {
  ok(cols.length + " active collection(s)");
  for (const c of cols) if (!c.image_url) warn(`Collection "${c.name}" has no image`);
}

console.log("\n== Settings ==");
const { data: rows } = await db
  .from("site_settings")
  .select("key, value")
  .in("key", ["site", "payment"]);
const siteV = rows?.find((r) => r.key === "site")?.value ?? {};
const payV = rows?.find((r) => r.key === "payment")?.value ?? null;

if (!s(siteV.contact?.phone)) fail("Contact phone is empty (Admin > Settings)");
else ok("Contact phone set");
if (!s(siteV.contact?.email)) fail("Contact email is empty");
else ok("Contact email set");
if (!s(siteV.contact?.address)) warn("Contact address is empty");
if (!s(siteV.social?.instagram) && !s(siteV.social?.facebook)) {
  warn("No Instagram/Facebook link in Settings");
}
for (const k of ["shipping", "returns", "privacy", "terms", "about"]) {
  if (!s(siteV.pages?.[k])) warn(`Policy page "${k}" is using the starter text. Read and edit it.`);
}

if (!payV) fail("Payment settings not saved yet (Admin > Payment)");
else {
  const cod = payV.cod?.enabled !== false;
  for (const m of ["bkash", "nagad"]) {
    if (payV[m]?.enabled && !s(payV[m]?.number)) fail(`${m} is on but has no number`);
    else if (payV[m]?.enabled) ok(`${m} on, number set`);
  }
  if (!cod && !payV.bkash?.enabled && !payV.nagad?.enabled) fail("No payment method is on");
  else ok("At least one payment method is on");
}

const { count: zones } = await db
  .from("delivery_zones")
  .select("id", { count: "exact", head: true });
if ((zones ?? 0) < 3) warn("Fewer than 3 delivery zones");
else ok("Delivery zones: " + zones);

console.log("\n== Test data left behind ==");
for (const [table, label] of [
  ["orders", "orders"],
  ["messages", "messages"],
  ["reviews", "reviews"],
]) {
  const { count } = await db.from(table).select("id", { count: "exact", head: true });
  if (count) warn(`${count} ${label} exist. If they are test data, delete them before launch.`);
  else ok(`No ${label}`);
}

console.log("\n== Admin accounts ==");
const { data: admins } = await db.from("profiles").select("id").eq("role", "admin");
if (!admins?.length) fail("No admin account");
else ok(admins.length + " admin account(s)");

console.log("\n== Courier keys ==");
const pathaoLive = (process.env.PATHAO_BASE_URL || "").includes("api-hermes");
if (process.env.PATHAO_CLIENT_ID) {
  pathaoLive
    ? ok("Pathao is on LIVE")
    : warn("Pathao is on SANDBOX. Switch to live keys before launch.");
} else warn("Pathao keys missing");
if (!process.env.STEADFAST_API_KEY) warn("Steadfast keys missing");

console.log(`\nDone. ${fails} FAIL, ${warns} WARN.`);