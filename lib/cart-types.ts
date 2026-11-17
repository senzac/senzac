export type CartInputItem = { variantId: string; quantity: number };

export type PricedLine = {
  variantId: string;
  productId: string | null;
  slug: string | null;
  name: string;
  image: string | null;
  size: string;
  color: string;
  sku: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  stock: number;
  available: boolean;
  message: string | null;
};

export type PricedCart = {
  lines: PricedLine[];
  itemCount: number;
  subtotal: number;
  bundleDiscount: number;
  couponCode: string | null;
  couponDiscount: number;
  couponError: string | null;
  deliveryCharge: number | null;
  total: number;
};