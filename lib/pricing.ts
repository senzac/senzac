export type BundleOffer = {
  quantity: number;
  total_price: number;
  product_id: string | null;
};

export type Unit = { productId: string; price: number };

const round2 = (n: number) => Math.round(n * 100) / 100;

// Dami T-shirt age pack-e dhore, shobcheye kom khoroch ber kore
function bestCost(prices: number[], offers: BundleOffer[]): number {
  const sorted = [...prices].sort((a, b) => b - a);
  const n = sorted.length;
  const prefix = [0];
  for (let i = 0; i < n; i++) prefix.push(prefix[i] + sorted[i]);

  const dp: number[] = new Array(n + 1).fill(Infinity);
  dp[0] = 0;

  for (let i = 1; i <= n; i++) {
    dp[i] = dp[i - 1] + sorted[i - 1];
    for (const o of offers) {
      if (o.quantity <= i) {
        const regular = prefix[i] - prefix[i - o.quantity];
        const packCost = Math.min(o.total_price, regular);
        dp[i] = Math.min(dp[i], dp[i - o.quantity] + packCost);
      }
    }
  }
  return dp[n];
}

export function computeBundleDiscount(
  units: Unit[],
  offers: BundleOffer[]
): number {
  if (units.length === 0 || offers.length === 0) return 0;

  const specific = new Map<string, BundleOffer[]>();
  const general: BundleOffer[] = [];
  for (const o of offers) {
    if (o.product_id) {
      const list = specific.get(o.product_id) ?? [];
      list.push(o);
      specific.set(o.product_id, list);
    } else {
      general.push(o);
    }
  }

  const byProduct = new Map<string, number[]>();
  const pool: number[] = [];
  let regular = 0;

  for (const u of units) {
    regular += u.price;
    if (specific.has(u.productId)) {
      const list = byProduct.get(u.productId) ?? [];
      list.push(u.price);
      byProduct.set(u.productId, list);
    } else {
      pool.push(u.price);
    }
  }

  let bundled = bestCost(pool, general);
  byProduct.forEach((prices, pid) => {
    bundled += bestCost(prices, specific.get(pid) ?? []);
  });

  return round2(Math.max(0, regular - bundled));
}