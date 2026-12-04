import { existsSync, readFileSync } from "node:fs";

const OFFICIAL = {
  base: "https://courier-api-sandbox.pathao.com",
  id: "7N1aMJQbWm",
  secret: "wRcaibZkUdSNz2EI9ZyuXLINrnAv0TdPUPXMnD39",
  user: "test@pathao.com",
  pass: "lovePathao",
};

const mask = (s) =>
  s.length <= 4 ? "*".repeat(s.length) : s.slice(0, 2) + "***" + s.slice(-2);

async function tryLogin(base, id, secret, user, pass) {
  try {
    const res = await fetch(
      `${base.replace(/\/$/, "")}/aladdin/api/v1/issue-token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          client_id: id,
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

if (!existsSync(".env.local")) {
  console.log(".env.local not found. Run this from C:\\projects\\senzac");
  process.exit(1);
}
const raw = readFileSync(".env.local", "utf8").replace(/^\uFEFF/, "");

function line(name) {
  let last = null;
  for (const l of raw.split(/\r?\n/)) {
    const m = l.match(new RegExp(`^\\s*${name}\\s*=(.*)$`));
    if (m) last = m[1];
  }
  return last;
}

// Tumi ja likhecho
function typed(v) {
  let s = (v ?? "").trim();
  const q = s.match(/^(["'])(.*)\1$/);
  if (q) s = q[2];
  else s = s.split("#")[0].trim();
  return s.replace(/\\\$/g, "$");
}

// Next.js ja dekhe ($ expand hoy, # comment hoy)
function seen(v) {
  let s = (v ?? "").trim();
  const q = s.match(/^(["'])(.*)\1$/);
  if (q) s = q[2];
  else s = s.split("#")[0].trim();
  return s
    .replace(/\\\$/g, "\u0000")
    .replace(/\$\{?[A-Za-z_][A-Za-z0-9_]*\}?/g, "")
    .replace(/\u0000/g, "$");
}

const names = {
  base: "PATHAO_BASE_URL",
  id: "PATHAO_CLIENT_ID",
  secret: "PATHAO_CLIENT_SECRET",
  user: "PATHAO_USERNAME",
  pass: "PATHAO_PASSWORD",
};

const t = {};
const s = {};
console.log("== Your .env.local ==");
for (const [k, name] of Object.entries(names)) {
  const v = line(name);
  if (v === null) {
    console.log(`${name}: MISSING`);
    t[k] = "";
    s[k] = "";
    continue;
  }
  t[k] = typed(v);
  s[k] = seen(v);
  const changed = t[k] !== s[k];
  const same =
    k !== "base" && OFFICIAL[k] === t[k] ? " | = Pathao sandbox test value" : "";
  console.log(
    `${name}: ${k === "base" ? t[k] : mask(t[k])} (${t[k].length} chars)${same}${
      changed
        ? `  <-- PROBLEM: Next.js sees ${s[k].length} chars (a $ or # is changing it)`
        : ""
    }`
  );
}

console.log("\nA) Pathao official sandbox test values:");
console.log(
  await tryLogin(OFFICIAL.base, OFFICIAL.id, OFFICIAL.secret, OFFICIAL.user, OFFICIAL.pass)
);

const base = t.base || OFFICIAL.base;
console.log("\nB) Your values, exactly as you typed them:");
const b = await tryLogin(base, t.id, t.secret, t.user, t.pass);
console.log(b);

console.log("\nC) Your values, as Next.js sees them:");
const c = await tryLogin(base, s.id, s.secret, s.user, s.pass);
console.log(c);

console.log("\n== Meaning ==");
if (b.startsWith("OK") && !c.startsWith("OK")) {
  console.log("Your password is right, but $ or # breaks it in .env.local. Use \\$ for $ and wrap the value in \"...\" for #. Or set a simple password.");
} else if (b.startsWith("OK") && c.startsWith("OK")) {
  console.log("Everything is fine. Restart the dev server (Ctrl+C, npm run dev) and test again.");
} else {
  console.log("Pathao does not accept this username/password. Use your Pathao merchant EMAIL (not phone), and set a new password with Forgot password on Pathao.");
}