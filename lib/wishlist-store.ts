"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getWishlist, setWishlist } from "@/app/(shop)/wishlist/actions";

type State = { loaded: boolean; loggedIn: boolean; ids: string[] };

const SERVER_STATE: State = { loaded: false, loggedIn: false, ids: [] };
let state: State = SERVER_STATE;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot() {
  return state;
}

function getServerSnapshot() {
  return SERVER_STATE;
}

async function ensureLoaded(): Promise<void> {
  if (state.loaded) return;
  if (!loading) {
    loading = getWishlist()
      .then((r) => set({ loaded: true, loggedIn: r.loggedIn, ids: r.ids }))
      .catch(() => set({ ...state, loaded: true }))
      .finally(() => {
        loading = null;
      });
  }
  await loading;
}

async function toggle(productId: string) {
  await ensureLoaded();

  if (!state.loggedIn) {
    const here = window.location.pathname + window.location.search;
    window.location.assign(`/account/login?next=${encodeURIComponent(here)}`);
    return;
  }

  const had = state.ids.includes(productId);
  const before = state;
  set({
    ...state,
    ids: had
      ? state.ids.filter((x) => x !== productId)
      : [...state.ids, productId],
  });

  const res = await setWishlist(productId, !had);
  if (res.notLoggedIn) {
    window.location.assign("/account/login");
    return;
  }
  if (res.error) set(before);
}

export function useWishlist() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    void ensureLoaded();
  }, []);

  return {
    ids: s.ids,
    loggedIn: s.loggedIn,
    has: (id: string) => s.ids.includes(id),
    toggle,
  };
}