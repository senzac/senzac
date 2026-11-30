declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    senzacAdsConversion?: string;
  }
}

const CUR = "BDT";

export type TrackItem = {
  id: string;
  name: string;
  price: number;
  quantity?: number;
};

// Script load hote ektu somoy lage, tai ready hole event pathay
export function whenTrackingReady(fn: () => void) {
  let tries = 0;
  const timer = setInterval(() => {
    tries++;
    const ready = !!(window.fbq || window.gtag);
    if (ready || tries > 12) {
      clearInterval(timer);
      if (ready) fn();
    }
  }, 300);
  return () => clearInterval(timer);
}

export function trackViewContent(i: TrackItem) {
  window.fbq?.("track", "ViewContent", {
    content_ids: [i.id],
    content_name: i.name,
    content_type: "product",
    value: i.price,
    currency: CUR,
  });
  window.gtag?.("event", "view_item", {
    currency: CUR,
    value: i.price,
    items: [{ item_id: i.id, item_name: i.name, price: i.price }],
  });
}

export function trackAddToCart(i: TrackItem) {
  const qty = i.quantity ?? 1;
  const value = i.price * qty;
  window.fbq?.("track", "AddToCart", {
    content_ids: [i.id],
    content_name: i.name,
    content_type: "product",
    value,
    currency: CUR,
  });
  window.gtag?.("event", "add_to_cart", {
    currency: CUR,
    value,
    items: [
      { item_id: i.id, item_name: i.name, price: i.price, quantity: qty },
    ],
  });
}

export function trackInitiateCheckout() {
  window.fbq?.("track", "InitiateCheckout");
  window.gtag?.("event", "begin_checkout");
}

export function trackPurchase(p: {
  orderNumber: string;
  value: number;
  ids: string[];
}) {
  window.fbq?.(
    "track",
    "Purchase",
    {
      value: p.value,
      currency: CUR,
      content_ids: p.ids,
      content_type: "product",
    },
    { eventID: p.orderNumber }
  );
  window.gtag?.("event", "purchase", {
    transaction_id: p.orderNumber,
    value: p.value,
    currency: CUR,
  });
  if (window.senzacAdsConversion) {
    window.gtag?.("event", "conversion", {
      send_to: window.senzacAdsConversion,
      value: p.value,
      currency: CUR,
      transaction_id: p.orderNumber,
    });
  }
}