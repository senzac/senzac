import { existsSync, readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "app/admin/(panel)/products/new/ProductForm.tsx",
  "app/admin/(panel)/products/[id]/EditForm.tsx",
  "app/admin/(panel)/products/[id]/ColorImages.tsx",
  "app/admin/(panel)/collections/CollectionsManager.tsx",
];

const SIG =
  /async function (uploadImage|upload)\(file: File(, side: string)?\): Promise<string> \{/;
const IMPORT = 'import { createClient } from "@/lib/supabase/client";';

for (const f of FILES) {
  if (!existsSync(f)) {
    console.log("MISSING     ", f);
    continue;
  }
  const src = readFileSync(f, "utf8");

  if (src.includes("optimizeImage")) {
    console.log("ALREADY DONE", f);
    continue;
  }
  if (!SIG.test(src) || !src.includes(IMPORT)) {
    console.log("NOT PATCHED ", f, "(code looks different, tell Claude)");
    continue;
  }

  const out = src
    .replace(
      IMPORT,
      IMPORT + '\nimport { optimizeImage } from "@/lib/image-optimize";'
    )
    .replace(
      SIG,
      (_m, name, side) =>
        `async function ${name}(original: File${side ?? ""}): Promise<string> {\n  const file = await optimizeImage(original);`
    );

  writeFileSync(f, out);
  console.log("PATCHED     ", f);
}