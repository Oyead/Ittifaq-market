import type { MarketGlyphName } from "@/components/ornaments";

import type { MarketTone } from "./marketplace";

export const CART_STORAGE_KEY = "ittifaq:cart";
export const CART_EVENT = "ittifaq:cart-changed";
export const MAX_CART_QUANTITY = 10;
export const DELIVERY_FEE = 35;

export type CartEntry = {
  id: string;
  quantity: number;
};

export type CartListing = {
  id: string;
  title: string;
  category: string;
  priceValue: number;
  location: string;
  condition: string;
  glyph: MarketGlyphName;
  tone: MarketTone;
  sellerId: string;
};

export type CheckoutListing = CartListing & {
  listingId: number;
};

export type CartDetail = {
  items: CartEntry[];
  count: number;
};

const EMPTY_CART: CartEntry[] = [];

let cachedRaw: string | null | undefined;
let cachedEntries: CartEntry[] = EMPTY_CART;

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_CART_QUANTITY, Math.max(1, Math.round(value)));
}

function isCartEntry(value: unknown): value is CartEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === "string" && typeof entry.quantity === "number";
}

function parseCart(raw: string | null): CartEntry[] {
  if (!raw) return EMPTY_CART;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_CART;

    const entries = parsed.filter(isCartEntry).map((entry) => ({
      id: entry.id,
      quantity: clampQuantity(entry.quantity),
    }));
    return entries.length > 0 ? entries : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

export function getCartSnapshot(): CartEntry[] {
  if (typeof window === "undefined") return EMPTY_CART;

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(CART_STORAGE_KEY);
  } catch {
    return EMPTY_CART;
  }

  if (raw === cachedRaw) return cachedEntries;

  cachedRaw = raw;
  cachedEntries = parseCart(raw);
  return cachedEntries;
}

export function getEmptyCartSnapshot(): CartEntry[] {
  return EMPTY_CART;
}

export function subscribeToCart(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  function handleStorage(event: StorageEvent) {
    if (event.key === CART_STORAGE_KEY || event.key === null) onChange();
  }

  window.addEventListener(CART_EVENT, onChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(CART_EVENT, onChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function readCart(): CartEntry[] {
  return getCartSnapshot();
}

export function writeCart(entries: CartEntry[]): CartEntry[] {
  if (typeof window === "undefined") return entries;

  const raw = JSON.stringify(entries);
  window.localStorage.setItem(CART_STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedEntries = entries;
  window.dispatchEvent(
    new CustomEvent<CartDetail>(CART_EVENT, {
      detail: { items: entries, count: cartCount(entries) },
    }),
  );
  return entries;
}

export function addToCart(id: string, quantity = 1): CartEntry[] {
  const entries = readCart();
  const existing = entries.find((entry) => entry.id === id);

  const next = existing
    ? entries.map((entry) =>
        entry.id === id
          ? { ...entry, quantity: clampQuantity(entry.quantity + quantity) }
          : entry,
      )
    : [...entries, { id, quantity: clampQuantity(quantity) }];

  return writeCart(next);
}

export function removeFromCart(id: string): CartEntry[] {
  return writeCart(readCart().filter((entry) => entry.id !== id));
}

export function setCartQuantity(id: string, quantity: number): CartEntry[] {
  return writeCart(
    readCart().map((entry) =>
      entry.id === id ? { ...entry, quantity: clampQuantity(quantity) } : entry,
    ),
  );
}

export function cartCount(entries: CartEntry[]): number {
  return entries.reduce((total, entry) => total + entry.quantity, 0);
}
