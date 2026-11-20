import { existsSync, readFileSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";

const expected = [
  "proxy.ts",
  "app/layout.tsx",
  "app/globals.css",
  "app/not-found.tsx",
  "app/robots.ts",
  "app/auth/callback/route.ts",
  "app/(shop)/layout.tsx",
  "app/(shop)/page.tsx",
  "app/(shop)/about/page.tsx",
  "app/(shop)/contact/page.tsx",
  "app/(shop)/policies/[slug]/page.tsx",
  "app/(shop)/shop/page.tsx",
  "app/(shop)/search/page.tsx",
  "app/(shop)/collections/page.tsx",
  "app/(shop)/collections/[slug]/page.tsx",
  "app/(shop)/products/[slug]/page.tsx",
  "app/(shop)/products/[slug]/notify-actions.ts",
  "app/(shop)/cart/page.tsx",
  "app/(shop)/cart/actions.ts",
  "app/(shop)/cart/CartView.tsx",
  "app/(shop)/checkout/page.tsx",
  "app/(shop)/checkout/actions.ts",
  "app/(shop)/checkout/CheckoutForm.tsx",
  "app/(shop)/order-success/page.tsx",
  "app/(shop)/track-order/page.tsx",
  "app/(shop)/track-order/actions.ts",
  "app/(shop)/track-order/TrackOrder.tsx",
  "app/(shop)/wishlist/page.tsx",
  "app/(shop)/wishlist/actions.ts",
  "app/(shop)/wishlist/WishlistGrid.tsx",
  "app/(shop)/account/page.tsx",
  "app/(shop)/account/actions.ts",
  "app/(shop)/account/AuthForms.tsx",
  "app/(shop)/account/ProfileForm.tsx",
  "app/(shop)/account/login/page.tsx",
  "app/(shop)/account/register/page.tsx",
  "app/(shop)/account/forgot-password/page.tsx",
  "app/(shop)/account/reset-password/page.tsx",
  "app/(shop)/account/orders/page.tsx",
  "app/(shop)/account/orders/[id]/page.tsx",
  "app/admin/login/page.tsx",
  "app/admin/login/actions.ts",
  "app/admin/(panel)/layout.tsx",
  "app/admin/(panel)/page.tsx",
  "app/admin/(panel)/AdminNav.tsx",
  "app/admin/(panel)/products/page.tsx",
  "app/admin/(panel)/products/new/page.tsx",
  "app/admin/(panel)/products/new/actions.ts",
  "app/admin/(panel)/products/new/ProductForm.tsx",
  "app/admin/(panel)/products/[id]/page.tsx",
  "app/admin/(panel)/products/[id]/actions.ts",
  "app/admin/(panel)/products/[id]/EditForm.tsx",
  "app/admin/(panel)/products/[id]/variant-actions.ts",
  "app/admin/(panel)/products/[id]/VariantsManager.tsx",
  "app/admin/(panel)/products/[id]/size-chart-actions.ts",
  "app/admin/(panel)/products/[id]/SizeChartEditor.tsx",
  "app/admin/(panel)/products/[id]/collection-actions.ts",
  "app/admin/(panel)/products/[id]/ProductCollections.tsx",
  "app/admin/(panel)/products/[id]/color-image-actions.ts",
  "app/admin/(panel)/products/[id]/ColorImages.tsx",
  "app/admin/(panel)/products/[id]/related-actions.ts",
  "app/admin/(panel)/products/[id]/RelatedProducts.tsx",
  "app/admin/(panel)/collections/page.tsx",
  "app/admin/(panel)/collections/actions.ts",
  "app/admin/(panel)/collections/CollectionsManager.tsx",
  "app/admin/(panel)/size-charts/page.tsx",
  "app/admin/(panel)/size-charts/actions.ts",
  "app/admin/(panel)/size-charts/TemplatesManager.tsx",
  "app/admin/(panel)/bundles/page.tsx",
  "app/admin/(panel)/bundles/actions.ts",
  "app/admin/(panel)/bundles/BundlesManager.tsx",
  "app/admin/(panel)/coupons/page.tsx",
  "app/admin/(panel)/coupons/actions.ts",
  "app/admin/(panel)/coupons/CouponsManager.tsx",
  "app/admin/(panel)/shipping/page.tsx",
  "app/admin/(panel)/shipping/actions.ts",
  "app/admin/(panel)/shipping/ShippingForm.tsx",
  "app/admin/(panel)/payment/page.tsx",
  "app/admin/(panel)/payment/actions.ts",
  "app/admin/(panel)/payment/PaymentForm.tsx",
  "app/admin/(panel)/orders/page.tsx",
  "app/admin/(panel)/orders/actions.ts",
  "app/admin/(panel)/orders/[id]/page.tsx",
  "app/admin/(panel)/orders/[id]/OrderControls.tsx",
  "app/admin/(panel)/banners/page.tsx",
  "app/admin/(panel)/banners/actions.ts",
  "app/admin/(panel)/banners/BannersManager.tsx",
  "app/admin/(panel)/settings/page.tsx",
  "app/admin/(panel)/settings/actions.ts",
  "app/admin/(panel)/settings/SettingsForm.tsx",
  "app/admin/(panel)/customers/page.tsx",
  "app/admin/(panel)/customers/[phone]/page.tsx",
  "app/admin/(panel)/inventory/page.tsx",
  "app/admin/(panel)/inventory/InventoryTable.tsx",
  "components/Header.tsx",
  "components/Footer.tsx",
  "components/CartLink.tsx",
  "components/MobileMenu.tsx",
  "components/ProductCard.tsx",
  "components/ProductSection.tsx",
  "components/ProductView.tsx",
  "components/HeroBanners.tsx",
  "components/HeroSlider.tsx",
  "components/CollectionsSection.tsx",
  "components/BrandStory.tsx",
  "components/CatalogView.tsx",
  "components/TextPage.tsx",
  "components/WishlistButton.tsx",
  "components/NotifyMe.tsx",
  "components/AccountNav.tsx",
  "components/LogoutButton.tsx",
  "components/admin/ChartGrid.tsx",
  "lib/supabase/client.ts",
  "lib/supabase/server.ts",
  "lib/supabase/admin.ts",
  "lib/admin.ts",
  "lib/customer.ts",
  "lib/phone.ts",
  "lib/pricing.ts",
  "lib/cart-pricing.ts",
  "lib/cart-types.ts",
  "lib/cart-store.ts",
  "lib/wishlist-store.ts",
  "lib/shop.ts",
  "lib/size-chart.ts",
  "lib/bd-locations.ts",
  "lib/payment-settings.ts",
  "lib/order-status.ts",
  "lib/order-emails.ts",
  "lib/email.ts",
  "lib/email-templates.ts",
  "lib/stock-notify.ts",
  "lib/rate-limit.ts",
  "lib/site-settings.ts",
  "lib/site-data.ts",
];

const stray = [
  "components/account",
  "app/app",
  "app/admin/login/(panel)",
  "app/admin/(panel)/products/[slug]",
  "app/admin/(panel)/login",
  "lib/lib",
];

const mustContain = {
  "app/(shop)/account/actions.ts": ["export async function signIn", "export async function updateProfile"],
  "app/(shop)/cart/actions.ts": ["export async function priceCart"],
  "app/(shop)/checkout/actions.ts": ["export async function placeOrder", "export async function priceCheckout"],
  "app/(shop)/track-order/actions.ts": ["export async function trackOrder"],
  "app/(shop)/wishlist/actions.ts": ["export async function setWishlist"],
  "app/(shop)/products/[slug]/notify-actions.ts": ["subscribeBackInStock"],
  "app/admin/login/actions.ts": ["adminLogin", "adminLogout"],
  "app/admin/(panel)/orders/actions.ts": ["approvePayment"],
  "app/admin/(panel)/settings/actions.ts": ["saveSiteSettings"],
  "app/admin/(panel)/banners/actions.ts": ["createBanner", "moveBanner"],
  "app/(shop)/about/page.tsx": ["getSiteSettings"],
  "app/(shop)/contact/page.tsx": ["getSiteSettings"],
  "app/(shop)/policies/[slug]/page.tsx": ["POLICY_TITLES"],
  "components/Footer.tsx": ["getSiteSettings", "/policies/shipping"],
  "components/ProductView.tsx": ["WishlistButton", "useCart"],
  "lib/site-data.ts": ["getSiteSettings"],
  "lib/site-settings.ts": ["POLICY_TITLES", "parseSiteSettings"],
};

let problems = 0;
const bad = (m) => {
  problems++;
  console.log("  PROBLEM  " + m);
};
const ok = (m) => console.log("  ok       " + m);

console.log("\n=== 1) FILE CHECK ===\n");

let missing = 0;
for (const f of expected) {
  if (!existsSync(f)) {
    missing++;
    bad("MISSING  " + f);
  } else if (statSync(f).size < 20) {
    bad("EMPTY    " + f);
  }
}
if (missing === 0) ok("dorkari shob file ache");

for (const s of stray) {
  if (existsSync(s)) bad("VUL FOLDER  " + s + "  (eta thakar kotha na, vitor-er file thik jaygay soriye eta muche dao)");
}

for (const [file, needles] of Object.entries(mustContain)) {
  if (!existsSync(file)) continue;
  const text = readFileSync(file, "utf8");
  for (const n of needles) {
    if (!text.includes(n)) bad(`VUL CODE  ${file}  ->  "${n}" nei (onno file-er code boshe geche?)`);
  }
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p.replaceAll("\\", "/"));
  }
  return out;
}

for (const f of walk("app")) {
  const base = f.split("/").pop();
  const text = readFileSync(f, "utf8");
  if (/^(page|layout)\.tsx$/.test(base) && !text.includes("export default")) {
    bad("NO DEFAULT EXPORT  " + f + "  (file adha ba khali)");
  }
  if (/(^actions|-actions)\.ts$/.test(base)) {
    const first = text.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
    if (!first.includes("use server")) bad('"use server" nei  ' + f);
  }
}

console.log("\n=== 2) PAGE CHECK (npm run dev chalu thakte hobe) ===\n");

const base = process.env.SITE_CHECK_URL || "http://localhost:3000";
const routes = [
  "/",
  "/shop",
  "/search",
  "/collections",
  "/cart",
  "/checkout",
  "/about",
  "/contact",
  "/policies/shipping",
  "/policies/returns",
  "/policies/privacy",
  "/policies/terms",
  "/track-order",
  "/wishlist",
  "/account/login",
  "/account/register",
  "/admin/login",
  "/robots.txt",
];

for (const path of routes) {
  try {
    const res = await fetch(base + path, { signal: AbortSignal.timeout(40000) });
    const body = await res.text();
    const final = new URL(res.url).pathname;
    const moved = final !== path ? `  (-> ${final})` : "";
    if (res.status === 404) bad(`404   ${path}  (page file nei ba vul jaygay)`);
    else if (res.status >= 500) bad(`${res.status}   ${path}  (page-e error)`);
    else if (body.includes("will be available soon")) {
      bad(`KHALI ${path}  (page ache, kintu Settings-e lekha nei)`);
    } else ok(`${res.status}   ${path}${moved}`);
  } catch (e) {
    bad(`${path}  load hoy ni (npm run dev chalu ache?)  ${e.message}`);
    break;
  }
}

console.log("\n=== 3) SETTINGS DATA (database) ===\n");

try {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(`${url}/rest/v1/site_settings?key=eq.site&select=value`, {
    headers: { apikey: key },
  });
  const rows = await r.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    bad("Settings database-e nei. Admin -> Settings e Save hoy ni.");
  } else {
    const v = rows[0].value ?? {};
    const len = (x) => (typeof x === "string" ? x.trim().length : 0);
    console.log("  contact phone : " + (len(v.contact?.phone) ? "ache" : "nei"));
    console.log("  contact email : " + (len(v.contact?.email) ? "ache" : "nei"));
    console.log("  instagram     : " + (len(v.social?.instagram) ? "ache" : "nei"));
    console.log("  facebook      : " + (len(v.social?.facebook) ? "ache" : "nei"));
    for (const k of ["about", "shipping", "returns", "privacy", "terms"]) {
      console.log(`  page ${k.padEnd(9)}: ${len(v.pages?.[k])} akkhor`);
    }
  }
} catch (e) {
  bad("Settings check hoy ni: " + e.message);
}

console.log(
  problems === 0
    ? "\nKono problem pawa jay ni.\n"
    : `\n${problems} ta PROBLEM. Upor-er PROBLEM line-gulo amake pathao.\n`
);