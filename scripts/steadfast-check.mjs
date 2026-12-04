import { existsSync, readFileSync } from "node:fs";

if (!existsSync(".env.local")) {
  console.log(".env.local not found. Run this from C:\\projects\\senzac");
  process.exit(1);
}

const raw = readFileSync(".env.local", "utf8").replace(/^\uFEFF/, "");
function get(name) {
  let last = "";
  for (const l of raw.split(/\r?\n/)) {
    const m = l.match(new RegExp(`^\\s*${name}\\s*=(.*)$`));
    if (m) last = m[1].trim().replace(/^["']|["']$/g, "");
  }
  return last;
}

const key = get("STEADFAST_API_KEY");
const secret = get("STEADFAST_SECRET_KEY");
console.log(`API key: ${key.length} chars, Secret key: ${secret.length} chars\n`);

const headers = {
  "Api-Key": key,
  "Secret-Key": secret,
  "Content-Type": "application/json",
  Accept: "application/json",
};
const BASE = "https://portal.packzy.com/api/v1";

async function show(label, res) {
  const text = await res.text();
  console.log(`== ${label} ==`);
  console.log("HTTP", res.status);
  console.log(text.replace(/\s+/g, " ").slice(0, 500));
  console.log("");
}

await show("1. Balance (GET)", await fetch(`${BASE}/get_balance`, { headers }));

// Direct bhul request: address ar phone nei, tai parcel toiri hobe na
await show(
  "2. create_order with MISSING fields (no parcel will be created)",
  await fetch(`${BASE}/create_order`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      invoice: "SZ-CHECK0001",
      recipient_name: "Test",
      cod_amount: 100,
    }),
  })
);