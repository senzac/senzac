import { existsSync, readFileSync } from "node:fs";

const FILES = [
  "lib/couriers/types.ts",
  "lib/couriers/steadfast.ts",
  "lib/couriers/pathao.ts",
  "lib/couriers/pathao-stores.ts",
  "lib/couriers/index.ts",
  "app/admin/(panel)/courier/actions.ts",
  "app/admin/(panel)/courier/CourierTest.tsx",
  "app/admin/(panel)/courier/page.tsx",
  "app/admin/(panel)/orders/courier-actions.ts",
  "app/admin/(panel)/orders/[id]/CourierPanel.tsx",
];

// Pathao-r nijer dewa public test (sandbox) value
const OFFICIAL = {
  PATHAO_BASE_URL: "https://courier-api-sandbox.pathao.com",
  PATHAO_CLIENT_ID: "7N1aMJQbWm",
  PATHAO_CLIENT_SECRET: "wRcaibZkUdSNz2EI9ZyuXLINrnAv0TdPUPXMnD39",
  PATHAO_USERNAME: "test@pathao.com",
  PATHAO_PASSWORD: "lovePathao",
};

const KEYS = [...Object.keys(OFFICIAL), "PATHAO_STORE_ID"];

const mask = (s) =>
  s.length <= 4 ? "*".repeat(s.length) : s.slice(0, 2) + "***" + s.slice(-2);

async function tryLogin(base, cid, secret, user, pass) {
  try {
    const res = await fetch(
      `${base.replace(/\/$/, "")}/aladdin/api/v1/issue-token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          client_id: cid,
          client_secret: secret,
          username: user,
          password: pass,
          grant_type: "password",
        }),
      }
    );
    const json = await res.json().catch(() => null);
    return json?.access_token
      ? "OK (login worked)"
      : `FAILED (${res.status}): ${json?.message ?? json?.error ?? "unknown"}`;
  } catch (e) {
    return "FAILED (network): " + e.message;
  }
}

console.log("== 1. Files ==");
for (const f of FILES) console.log(existsSync(f) ? "OK     " : "MISSING", f);

console.log("\n== 2. .env.local (Pathao lines) ==");
if (!existsSync(".env.local")) {
  console.log(".env.local not found. Run this from C:\\projects\\senzac");
  process.exit(1);
}

const raw = readFileSync(".env.local", "utf8").replace(/^\uFEFF/, "");
const found = {};
raw.split(/\r?\n/).forEach((line, i) => {
  const m = line.match(/^\s*(PATHAO_[A-Z_]+)\s*=(.*)$/);
  if (m) (found[m[1]] ||= []).push({ line: i + 1, value: m[2] });
});

const mine = {};
for (const key of KEYS) {
  const list = found[key];
  if (!list) {
    console.log(`${key}: MISSING`);
    continue;
  }
  if (list.length > 1) {
    console.log(
      `${key}: WARNING it appears ${list.length} times (lines ${list.map((x) => x.line).join(", ")}). The last one is used.`
    );
  }
  const v = list[list.length - 1].value;
  const problems = [];
  if (v !== v.trim()) problems.push("space before/after the value");
  if (/^\s*["'].*["']\s*$/.test(v)) problems.push("value is inside quotes");
  if (v.includes("#")) problems.push("contains # (everything after it may be cut)");
  const clean = v.trim().replace(/^["']|["']$/g, "");
  mine[key] = clean;

  let note = "";
  if (key in OFFICIAL) {
    note =
      clean === OFFICIAL[key]
        ? " | same as Pathao sandbox test value"
        : " | DIFFERENT from Pathao sandbox test value";
  }
  const shown = key === "PATHAO_BASE_URL" ? clean : mask(clean);
  console.log(
    `${key}: ${shown} (${clean.length} chars)${note}${
      problems.length ? " | PROBLEM: " + problems.join(", ") : ""
    }`
  );
}

console.log("\n== 3. Pathao sandbox with the OFFICIAL test values ==");
console.log(
  await tryLogin(
    OFFICIAL.PATHAO_BASE_URL,
    OFFICIAL.PATHAO_CLIENT_ID,
    OFFICIAL.PATHAO_CLIENT_SECRET,
    OFFICIAL.PATHAO_USERNAME,
    OFFICIAL.PATHAO_PASSWORD
  )
);

console.log("\n== 4. Pathao with YOUR values ==");
console.log(
  await tryLogin(
    mine.PATHAO_BASE_URL || OFFICIAL.PATHAO_BASE_URL,
    mine.PATHAO_CLIENT_ID || "",
    mine.PATHAO_CLIENT_SECRET || "",
    mine.PATHAO_USERNAME || "",
    mine.PATHAO_PASSWORD || ""
  )
);