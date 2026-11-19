export type SiteSettings = {
  contact: { phone: string; email: string; address: string; hours: string };
  social: {
    instagram: string;
    facebook: string;
    tiktok: string;
    youtube: string;
  };
  brand: { title: string; text: string };
  pages: {
    about: string;
    shipping: string;
    returns: string;
    privacy: string;
    terms: string;
  };
};

export const DEFAULT_SITE: SiteSettings = {
  contact: { phone: "", email: "", address: "", hours: "" },
  social: { instagram: "", facebook: "", tiktok: "", youtube: "" },
  brand: {
    title: "The SENZAC Story",
    text: "SENZAC is a streetwear T-shirt brand from Bangladesh. We keep things simple: clean design, premium feel, and T-shirts made to wear every day.",
  },
  pages: { about: "", shipping: "", returns: "", privacy: "", terms: "" },
};

export const POLICY_TITLES: Record<string, string> = {
  shipping: "Shipping Policy",
  returns: "Return and Refund Policy",
  privacy: "Privacy Policy",
  terms: "Terms and Conditions",
};

function str(v: unknown, fallback = "") {
  return typeof v === "string" ? v : fallback;
}

export function parseSiteSettings(raw: unknown): SiteSettings {
  const r = raw as Record<string, Record<string, unknown> | undefined> | null;
  if (!r || typeof r !== "object") return DEFAULT_SITE;

  return {
    contact: {
      phone: str(r.contact?.phone),
      email: str(r.contact?.email),
      address: str(r.contact?.address),
      hours: str(r.contact?.hours),
    },
    social: {
      instagram: str(r.social?.instagram),
      facebook: str(r.social?.facebook),
      tiktok: str(r.social?.tiktok),
      youtube: str(r.social?.youtube),
    },
    brand: {
      title: str(r.brand?.title, DEFAULT_SITE.brand.title),
      text: str(r.brand?.text, DEFAULT_SITE.brand.text),
    },
    pages: {
      about: str(r.pages?.about),
      shipping: str(r.pages?.shipping),
      returns: str(r.pages?.returns),
      privacy: str(r.pages?.privacy),
      terms: str(r.pages?.terms),
    },
  };
}