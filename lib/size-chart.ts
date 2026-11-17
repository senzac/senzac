export type ChartUnit = "inch" | "cm";
export type ChartRow = { size: string; values: string[] };
export type SizeChart = {
  unit: ChartUnit;
  columns: string[];
  rows: ChartRow[];
};

export const EMPTY_CHART: SizeChart = { unit: "inch", columns: [], rows: [] };

export function parseChart(chart: unknown): SizeChart {
  const c = chart as {
    unit?: unknown;
    columns?: unknown;
    rows?: unknown;
  } | null;

  if (c && Array.isArray(c.columns) && Array.isArray(c.rows)) {
    return {
      unit: c.unit === "cm" ? "cm" : "inch",
      columns: (c.columns as unknown[]).map(String),
      rows: (c.rows as { size?: unknown; values?: unknown }[]).map((r) => ({
        size: String(r.size ?? ""),
        values: Array.isArray(r.values)
          ? (r.values as unknown[]).map(String)
          : [],
      })),
    };
  }
  return { unit: "inch", columns: [], rows: [] };
}

export function cleanChart(chart: SizeChart): {
  chart?: SizeChart;
  error?: string;
} {
  if (chart.unit !== "inch" && chart.unit !== "cm") {
    return { error: "Unit thik na." };
  }
  if (!Array.isArray(chart.columns) || !Array.isArray(chart.rows)) {
    return { error: "Chart thik na." };
  }
  if (chart.columns.length === 0) {
    return { error: "Kom-pokkhe ekta column dao (jemon Chest)." };
  }
  if (chart.columns.length > 10 || chart.rows.length > 12) {
    return { error: "Beshi column ba row dewa hoyeche." };
  }

  const columns = chart.columns.map((c) => String(c).trim());
  if (columns.some((c) => !c || c.length > 30)) {
    return { error: "Protita column-er naam dao (30 akkhor porjonto)." };
  }

  const rows: ChartRow[] = [];
  for (const r of chart.rows) {
    const size = String(r.size).trim();
    if (!size || size.length > 10) {
      return { error: "Protita row-e size dao (10 akkhor porjonto)." };
    }
    if (!Array.isArray(r.values) || r.values.length !== columns.length) {
      return { error: "Row-er value column-er songe mile ni." };
    }
    const values = r.values.map((v) => String(v).trim());
    if (values.some((v) => v.length > 20)) {
      return { error: "Value 20 akkhor-er beshi hote parbe na." };
    }
    rows.push({ size, values });
  }

  return { chart: { unit: chart.unit, columns, rows } };
}