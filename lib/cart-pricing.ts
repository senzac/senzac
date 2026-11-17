import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeBundleDiscount,
  type BundleOffer,
  type Unit,
} from "@/lib/pricing";
import type {
  CartInputItem,
  PricedCart,
  PricedLine,
} from "@/lib/cart-types";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_LINES = 30;
const MAX_QTY = 20;

export type CartInput = {
  items: CartInputItem[];
  couponCode?: string;
  zoneCode?: string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function emptyCart(): PricedCart {
  return {
    lines: [],
    itemCount: 0,
    subtotal: 0,
    bundleDiscount: 0,
    couponCode: null,
    couponDiscount: 0,
    couponError: null,
    deliveryCharge: null,
    total: 0,
  };
}

export async function calculateCart(input: CartInput): Promise<PricedCart> {
  if (!input || !Array.isArray(input.items)) return emptyCart();

  // Duplicate line merge, quantity limit
  const merged = new Map<string, number>();
  for (const it of input.items.slice(0, MAX_LINES)) {
    if (!it || typeof it.variantId !== "string" || !UUID.test(it.variantId)) {
      continue;
    }
    const q = Number(it.quantity);
    if (!Number.isInteger(q) || q < 1) continue;
    merged.set(
      it.variantId,
      Math.min((merged.get(it.variantId) ?? 0) + q, MAX_QTY)
    );
  }
  if (merged.size === 0) return emptyCart();

  const supabase = await createClient();
  const variantIds = Array.from(merged.keys());

  const { data: variantRows } = await supabase
    .from("product_variants")
    .select("id, product_id, sku, size, color, stock, is_active, front_image_url")
    .in("id", variantIds);

  const variants = new Map(
    (variantRows ?? []).map((v) => [v.id as string, v])
  );

  const productIds = Array.from(
    new Set((variantRows ?? []).map((v) => v.product_id as string))
  );

  const { data: productRows } = productIds.length
    ? await supabase
        .from("products")
        .select("id, name, slug, price, discount_price, front_image_url")
        .in("id", productIds)
    : { data: [] };

  const products = new Map(
    (productRows ?? []).map((p) => [p.id as string, p])
  );

  const lines: PricedLine[] = [];
  const units: Unit[] = [];
  let subtotal = 0;
  let itemCount = 0;

  merged.forEach((requested, variantId) => {
    const v = variants.get(variantId);
    const p = v ? products.get(v.product_id as string) : undefined;

    if (!v || !p) {
      lines.push({
        variantId,
        productId: null,
        slug: null,
        name: "This item is no longer available",
        image: null,
        size: "",
        color: "",
        sku: "",
        unitPrice: 0,
        originalPrice: 0,
        quantity: requested,
        stock: 0,
        available: false,
        message: "Please remove this item",
      });
      return;
    }

    const stock = Number(v.stock);
    const price = Number(p.price);
    const discount =
      p.discount_price !== null ? Number(p.discount_price) : null;
    const unit = discount !== null && discount < price ? discount : price;

    let quantity = requested;
    let available = true;
    let message: string | null = null;

    if (stock <= 0) {
      available = false;
      message = "Sold out";
    } else if (requested > stock) {
      quantity = stock;
      message = `Only ${stock} left`;
    }

    lines.push({
      variantId,
      productId: p.id as string,
      slug: p.slug as string,
      name: p.name as string,
      image: (v.front_image_url as string | null) ?? (p.front_image_url as string | null),
      size: v.size as string,
      color: v.color as string,
      sku: v.sku as string,
      unitPrice: unit,
      originalPrice: price,
      quantity,
      stock,
      available,
      message,
    });

    if (available) {
      subtotal += unit * quantity;
      itemCount += quantity;
      for (let i = 0; i < quantity; i++) {
        units.push({ productId: p.id as string, price: unit });
      }
    }
  });

  // Bundle offer
  const { data: offerRows } = await supabase
    .from("bundle_offers")
    .select("quantity, total_price, product_id")
    .eq("is_active", true);

  const offers: BundleOffer[] = (offerRows ?? []).map((o) => ({
    quantity: Number(o.quantity),
    total_price: Number(o.total_price),
    product_id: (o.product_id as string | null) ?? null,
  }));

  const bundleDiscount = computeBundleDiscount(units, offers);
  const afterBundle = round2(subtotal - bundleDiscount);

  // Coupon (server-e check, browser-e coupon table dekha jay na)
  let couponCode: string | null = null;
  let couponDiscount = 0;
  let couponError: string | null = null;

  const rawCode = String(input.couponCode ?? "").trim().toUpperCase();
  if (rawCode) {
    if (!/^[A-Z0-9_-]{3,30}$/.test(rawCode)) {
      couponError = "Invalid or expired coupon code.";
    } else {
      const admin = createAdminClient();
      const { data: c } = await admin
        .from("coupons")
        .select(
          "code, discount_type, discount_value, min_order_amount, expires_at, usage_limit, used_count, is_active"
        )
        .eq("code", rawCode)
        .maybeSingle();

      const expired =
        c?.expires_at && new Date(c.expires_at as string).getTime() < Date.now();
      const usedUp =
        c?.usage_limit !== null &&
        c?.usage_limit !== undefined &&
        Number(c.used_count) >= Number(c.usage_limit);

      if (!c || !c.is_active || expired || usedUp) {
        couponError = "Invalid or expired coupon code.";
      } else if (afterBundle < Number(c.min_order_amount)) {
        couponError = `Minimum order of \u09F3${Number(c.min_order_amount)} required for this coupon.`;
      } else {
        const value = Number(c.discount_value);
        couponDiscount =
          c.discount_type === "percentage"
            ? round2((afterBundle * value) / 100)
            : Math.min(value, afterBundle);
        couponCode = c.code as string;
      }
    }
  }

  // Delivery charge (zone dile)
  let deliveryCharge: number | null = null;
  if (input.zoneCode && /^[a-z_]{3,40}$/.test(input.zoneCode)) {
    const { data: zone } = await supabase
      .from("delivery_zones")
      .select("charge")
      .eq("code", input.zoneCode)
      .eq("is_active", true)
      .maybeSingle();
    if (zone) deliveryCharge = Number(zone.charge);
  }

  const total = round2(
    Math.max(0, afterBundle - couponDiscount) + (deliveryCharge ?? 0)
  );

  return {
    lines,
    itemCount,
    subtotal: round2(subtotal),
    bundleDiscount,
    couponCode,
    couponDiscount,
    couponError,
    deliveryCharge,
    total,
  };
}