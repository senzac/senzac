import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Shob replacement-er CSS ekoi thake, shudhu likhar dhoron choto hoy
const regexRules = [
  // h-X w-X  ->  size-X
  [
    /(^|[\s"'`{])((?:[a-z0-9-]+:)*)h-([\w.\-/%[\]()+,]+) \2w-\3(?=[\s"'`}])/g,
    "$1$2size-$3",
  ],
  // w-X h-X  ->  size-X
  [
    /(^|[\s"'`{])((?:[a-z0-9-]+:)*)w-([\w.\-/%[\]()+,]+) \2h-\3(?=[\s"'`}])/g,
    "$1$2size-$3",
  ],
];

const textRules = [
  ["tracking-[0.1em]", "tracking-widest"],
  ["gap-[2px]", "gap-0.5"],
  ["aspect-[4/3]", "aspect-4/3"],
  ["aspect-[3/4]", "aspect-3/4"],
  ["aspect-[4/5]", "aspect-4/5"],
  ["aspect-[16/7]", "aspect-16/7"],
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === "node_modules" || name === ".next") continue;
      walk(p, out);
    } else if (p.endsWith(".tsx")) {
      out.push(p);
    }
  }
  return out;
}

let changed = 0;
for (const file of ["app", "components"].flatMap((d) => walk(d))) {
  const before = readFileSync(file, "utf8");
  let text = before;

  for (const [rx, rep] of regexRules) {
    // duibar chalai, jate ekoi line-e ekadhik pair thakleo dhore
    text = text.replace(rx, rep).replace(rx, rep);
  }
  for (const [a, b] of textRules) text = text.split(a).join(b);

  if (text !== before) {
    writeFileSync(file, text);
    changed++;
    console.log("updated", file);
  }
}

console.log(`\n${changed} file-e class chhoto kora hoyeche.\n`);