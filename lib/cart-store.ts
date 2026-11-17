"use client";

import { useSyncExternalStore } from "react";

export type CartItem = { variantId: string; quantity: number };

type Snapshot = { items: CartItem[]; coupon: string };

const CART_KEY = "senzac_cart_v1";
const COUPON_KEY = "senzac_coupon_v1";
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_LINE_QTY = 20;
const MAX_LINES = 30;

const EMPTY: Snapshot = { items: [], coupon: "" };
let lastRaw = "\u0000";
let lastSnap: Snapshot = EMPTY;
const listeners = new Set<() => void>();

function parseItems(raw: string): CartItem[] {
  try {
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: CartItem[] = [];
    for (const row of data) {
      const r = row as { variantId?: unknown; quantity?: unknown };
      if (
        typeof r.variantId === "string" &&
        UUID.test(r.variantId) &&
        typeof r.quantity === "number" &&
        Number.isInteger(r.quantity) &&
        r.quantity >= 1
      ) {
        out.push({
          variantId: r.variantId,
          quantity: Math.min(r.quantity, MAX_LINE_QTY),
        });
      }
    }
    return out.slice(0, MAX_LINES);
  } catch {
    return [];
  }
}

function parseCoupon(raw: string): string {
  const c = raw.trim().toUpperCase();
  return /^[A-Z0-9_-]{3,30}$/.test(c) ? c : "";
}

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function getSnapshot(): Snapshot {
  const rawCart = read(CART_KEY);
  const rawCoupon = read(COUPON_KEY);
  const raw = rawCart + "\u0001" + rawCoupon;
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastSnap = { items: parseItems(rawCart), coupon: parseCoupon(rawCoupon) };
  }
  return lastSnap;
}

function getServerSnapshot(): Snapshot {
  return EMPTY;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CART_KEY || e.key === COUPON_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function write(items: CartItem[], coupon: string) {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
    if (coupon) window.localStorage.setItem(COUPON_KEY, coupon);
    else window.localStorage.removeItem(COUPON_KEY);
  } catch {
    // storage block thakle kichu korar nei
  }
  listeners.forEach((l) => l());
}

function add(variantId: string, quantity: number) {
  if (!UUID.test(variantId)) return;
  const s = getSnapshot();
  const items = [...s.items];
  const i = items.findIndex((x) => x.variantId === variantId);
  if (i >= 0) {
    items[i] = {
      variantId,
      quantity: Math.min(items[i].quantity + quantity, MAX_LINE_QTY),
    };
  } else if (items.length < MAX_LINES) {
    items.push({ variantId, quantity: Math.min(quantity, MAX_LINE_QTY) });
  }
  write(items, s.coupon);
}

function setQty(variantId: string, quantity: number) {
  const s = getSnapshot();
  if (quantity < 1) {
    write(s.items.filter((x) => x.variantId !== variantId), s.coupon);
    return;
  }
  write(
    s.items.map((x) =>
      x.variantId === variantId
        ? { variantId, quantity: Math.min(quantity, MAX_LINE_QTY) }
        : x
    ),
    s.coupon
  );
}

function remove(variantId: string) {
  const s = getSnapshot();
  write(s.items.filter((x) => x.variantId !== variantId), s.coupon);
}

function clear() {
  write([], "");
}

function setCoupon(code: string) {
  const s = getSnapshot();
  write(s.items, parseCoupon(code));
}

const noopSubscribe = () => () => {};

export function useCart() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const count = snap.items.reduce((sum, i) => sum + i.quantity, 0);

  return {
    items: snap.items,
    coupon: snap.coupon,
    count,
    ready,
    add,
    setQty,
    remove,
    clear,
    setCoupon,
  };
}