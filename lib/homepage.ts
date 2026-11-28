export const HOME_SECTIONS = [
  { id: "hero", label: "Hero banner slider" },
  { id: "trust", label: "Trust strip (COD, bKash & Nagad, delivery, tracking)" },
  { id: "collections", label: "Collections" },
  { id: "new", label: "New Arrivals" },
  { id: "marquee", label: "Scrolling brand text" },
  { id: "best", label: "Best Sellers" },
  { id: "bundles", label: "Bundle offers banner" },
  { id: "story", label: "Brand story" },
] as const;

export type HomeSectionId = (typeof HOME_SECTIONS)[number]["id"];
export type HomeSectionState = { id: HomeSectionId; enabled: boolean };

const IDS = HOME_SECTIONS.map((s) => s.id) as string[];

function ids(v: unknown): string[] {
  return Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string" && IDS.includes(x))
    : [];
}

export function parseHomepage(raw: unknown): HomeSectionState[] {
  const r = raw as { order?: unknown; hidden?: unknown } | null;
  const order = ids(r?.order);
  const hidden = new Set(ids(r?.hidden));

  // Kono setting save kora na thakle: scrolling text off (minimal look)
  if (!r) hidden.add("marquee");

  const seen = new Set<string>();
  const result: HomeSectionState[] = [];
  for (const id of [...order, ...IDS]) {
    if (seen.has(id)) continue;
    seen.add(id);
    result.push({ id: id as HomeSectionId, enabled: !hidden.has(id) });
  }
  return result;
}