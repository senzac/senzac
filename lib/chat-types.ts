export type ChatSettings = {
  enabled: boolean;
  whatsapp: string;
  messenger: string;
};

export function parseChatSettings(raw: unknown): ChatSettings {
  const r = (raw ?? {}) as Record<string, unknown>;
  const wa = typeof r.whatsapp === "string" ? r.whatsapp.trim() : "";
  const ms = typeof r.messenger === "string" ? r.messenger.trim() : "";
  return {
    enabled: r.enabled !== false,
    whatsapp: /^01[3-9]\d{8}$/.test(wa) ? wa : "",
    messenger: /^[A-Za-z0-9._-]{3,60}$/.test(ms) ? ms : "",
  };
}

export function whatsappUrl(n: string) {
  return n ? `https://wa.me/88${n}` : "";
}

export function messengerUrl(u: string) {
  return u ? `https://m.me/${u}` : "";
}