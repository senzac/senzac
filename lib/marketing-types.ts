export type Marketing = {
  metaPixel: string;
  ga4: string;
  adsId: string;
  adsLabel: string;
  gtm: string;
};

export const EMPTY_MARKETING: Marketing = {
  metaPixel: "",
  ga4: "",
  adsId: "",
  adsLabel: "",
  gtm: "",
};

// Script-e boshano hoy, tai shudhu thik format-er ID cholbe
export const MARKETING_RX: Record<keyof Marketing, RegExp> = {
  metaPixel: /^\d{5,20}$/,
  ga4: /^G-[A-Z0-9]{4,20}$/,
  adsId: /^AW-\d{5,20}$/,
  adsLabel: /^[A-Za-z0-9_-]{4,40}$/,
  gtm: /^GTM-[A-Z0-9]{4,12}$/,
};

export function parseMarketing(raw: unknown): Marketing {
  const r = (raw ?? {}) as Record<string, unknown>;
  const pick = (k: keyof Marketing) => {
    const v = typeof r[k] === "string" ? (r[k] as string).trim() : "";
    return MARKETING_RX[k].test(v) ? v : "";
  };
  return {
    metaPixel: pick("metaPixel"),
    ga4: pick("ga4"),
    adsId: pick("adsId"),
    adsLabel: pick("adsLabel"),
    gtm: pick("gtm"),
  };
}