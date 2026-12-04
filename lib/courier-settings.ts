export type CourierDefaults = {
  courier: "" | "steadfast" | "pathao";
  weight: number;
  markShipped: boolean;
};

export function parseCourierDefaults(raw: unknown): CourierDefaults {
  const r = (raw ?? {}) as Record<string, unknown>;
  const w = Number(r.weight);
  return {
    courier:
      r.courier === "steadfast" || r.courier === "pathao" ? r.courier : "",
    weight: w >= 0.1 && w <= 10 ? w : 0.5,
    markShipped: r.markShipped !== false,
  };
}