import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

const SKIP = new Set(["node_modules", ".next", ".git", ".vercel", ".turbo"]);

function walk(dir, prefix, out) {
  const entries = readdirSync(dir)
    .filter((n) => !SKIP.has(n) && !n.startsWith(".env"))
    .map((n) => ({ n, dir: statSync(join(dir, n)).isDirectory() }))
    .sort((a, b) => (a.dir === b.dir ? a.n.localeCompare(b.n) : a.dir ? -1 : 1));
  for (const e of entries) {
    out.push(prefix + e.n + (e.dir ? "/" : ""));
    if (e.dir) walk(join(dir, e.n), prefix + "  ", out);
  }
}

const tree = [];
walk(".", "", tree);

let env = [];
if (existsSync(".env.local")) {
  env = readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=(.*)$/))
    .filter(Boolean)
    .map((m) => `- ${m[1]} ${m[2].trim() ? "(set)" : "(empty)"}`);
}

const migrations = existsSync("supabase/migrations")
  ? readdirSync("supabase/migrations").sort().map((f) => "- " + f)
  : [];

let pkg = {};
try {
  pkg = JSON.parse(readFileSync("package.json", "utf8"));
} catch {}
const deps = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).map(
  ([k, v]) => `- ${k} ${v}`
);

let log = "";
try {
  log = execSync("git log --oneline -25", { encoding: "utf8" });
} catch {}

const text = [
  "# SENZAC website - handover",
  "",
  "## Rules for the assistant",
  "- Owner: Tanvir Ahmed Nafi, complete beginner. Reply in Banglish (Bangla in English letters), short, step by step.",
  "- Always give FULL replacement files (small edits failed before). He pastes with Ctrl+A, Ctrl+S.",
  "- Terminal: Command Prompt (cmd), NOT PowerShell. Dev server: npm run dev (keep one terminal running).",
  "- Project: C:\\projects\\senzac (Windows, VS Code). Never ask him to paste secret keys.",
  "- Do NOT start the Deploy step until he says so.",
  "- Most common bug: code pasted in the wrong folder. Check paths.",
  "",
  "## Stack",
  "Next.js App Router (cacheComponents style: Suspense + await connection()), TypeScript, Tailwind v4, Supabase (Postgres, Auth, Storage), Resend email, Vercel (planned).",
  "",
  "## Brand",
  "SENZAC, premium streetwear T-shirts, Bangladesh. Black/white minimal, Prada-like. Customer UI in English.",
  "",
  "## Done",
  "- Storefront: home (admin-ordered sections, hero banners desktop+mobile), shop/search/filters, product page (size guide, zoom, reviews, share + link preview, related), cart, checkout (bKash/Nagad manual + COD, bundles, coupons, delivery zones), accounts, wishlist, order tracking, emails, message widget.",
  "- Admin: dashboard, products/variants, inventory, orders, customers, collections, banners, homepage layout, bundles, coupons, shipping, payment, settings, messages, reviews, Ads & Tracking (Meta Pixel, GA4, Google Ads, GTM, product feed, sitemap), courier (Steadfast + Pathao booking and status sync), invoice/packing slip, CSV export, staff accounts (admin/staff roles).",
  "- Security: RLS, rate limits, security headers.",
  "",
  "## Not done yet",
  "- Deploy (GitHub, Vercel, domain, production Supabase, Google OAuth live URL, Resend domain, CRON_SECRET + cron, courier webhooks).",
  "- Steadfast account activation (API says Account is not active).",
  "- Ideas: phone OTP, payment gateway, newsletter, countdown timer, star rating on product cards, image compression on upload, Bangla toggle.",
  "",
  "## Env variable names (no values)",
  ...env,
  "",
  "## Migrations run",
  ...migrations,
  "",
  "## Dependencies",
  ...deps,
  "",
  "## Recent commits",
  log || "(none)",
  "",
  "## File tree",
  ...tree,
  "",
].join("\n");

writeFileSync("HANDOVER.md", text);
console.log("HANDOVER.md created (" + Math.round(text.length / 1024) + " KB)");