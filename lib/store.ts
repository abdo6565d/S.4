"use client";
import type { StoreShape } from "./types";
import { SEED } from "@/data/seed";

/**
 * Local DEMO store (used only when Supabase env vars are missing).
 * Admin CRUD writes to localStorage; public pages read the same store,
 * so edits show up immediately in the same browser.
 */
const KEY = "mindforge-demo-store-v2";
const listeners = new Set<() => void>();

export function loadStore(): StoreShape {
  if (typeof window === "undefined") return SEED;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(SEED);
    const store = { ...structuredClone(SEED), ...JSON.parse(raw) };
    // Old saved stores may carry an empty/stale partners list that hides
    // the Hawa Engine partner (and its logo) added later in the seed.
    const seedPartner = SEED.partners[0];
    const existing = store.partners?.find((p: { id: string }) => p.id === seedPartner.id);
    if (!existing) store.partners = [structuredClone(seedPartner), ...(store.partners ?? [])];
    else if (!existing.logo_url) existing.logo_url = seedPartner.logo_url;
    return store;
  } catch { return structuredClone(SEED); }
}
export function saveStore(store: StoreShape) {
  localStorage.setItem(KEY, JSON.stringify(store));
  listeners.forEach((fn) => fn());
  window.dispatchEvent(new Event("mf-store"));
}
export function subscribeStore(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("mf-store", fn);
  return () => { listeners.delete(fn); window.removeEventListener("mf-store", fn); };
}
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
