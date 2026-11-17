export type MethodSettings = {
  enabled: boolean;
  number: string;
  instructions: string;
};

export type PaymentSettings = {
  bkash: MethodSettings;
  nagad: MethodSettings;
  cod: { enabled: boolean };
};

export const DEFAULT_PAYMENT: PaymentSettings = {
  bkash: { enabled: false, number: "", instructions: "" },
  nagad: { enabled: false, number: "", instructions: "" },
  cod: { enabled: true },
};

function method(raw: unknown): MethodSettings {
  const r = raw as Partial<MethodSettings> | null;
  return {
    enabled: r?.enabled === true,
    number: typeof r?.number === "string" ? r.number : "",
    instructions: typeof r?.instructions === "string" ? r.instructions : "",
  };
}

export function parsePaymentSettings(raw: unknown): PaymentSettings {
  const r = raw as {
    bkash?: unknown;
    nagad?: unknown;
    cod?: { enabled?: unknown };
  } | null;
  if (!r) return DEFAULT_PAYMENT;
  return {
    bkash: method(r.bkash),
    nagad: method(r.nagad),
    cod: { enabled: r.cod?.enabled !== false },
  };
}