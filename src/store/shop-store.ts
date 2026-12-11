"use client";

import { useSyncExternalStore } from "react";
import { unitPrice, type Product } from "@/lib/products";

export type CartItem = { productId: string; optionId?: string; qty: number };

type State = { cart: CartItem[]; wishlist: string[] };

const KEY = "tedose-shop-v1";
const EMPTY: State = { cart: [], wishlist: [] };

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      state = {
        // Items whose product was removed are skipped by cartLines() at render time.
        cart: (parsed.cart ?? []).filter((i) => i.qty > 0),
        wishlist: parsed.wishlist ?? [],
      };
    }
  } catch {
    state = EMPTY;
  }
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      emit();
    }
  });
}

function emit() {
  listeners.forEach((l) => l());
}

function set(next: State) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or disabled — keep in memory */
  }
  emit();
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  // state may have just loaded from storage
  listener();
  return () => listeners.delete(listener);
}

const sameLine = (a: CartItem, productId: string, optionId?: string) =>
  a.productId === productId && (a.optionId ?? "") === (optionId ?? "");

export const shop = {
  addToCart(productId: string, optionId?: string, qty = 1) {
    const existing = state.cart.find((i) => sameLine(i, productId, optionId));
    const cart = existing
      ? state.cart.map((i) =>
          i === existing ? { ...i, qty: Math.min(99, i.qty + qty) } : i,
        )
      : [...state.cart, { productId, optionId, qty }];
    set({ ...state, cart });
  },
  setQty(productId: string, optionId: string | undefined, qty: number) {
    const cart =
      qty <= 0
        ? state.cart.filter((i) => !sameLine(i, productId, optionId))
        : state.cart.map((i) =>
            sameLine(i, productId, optionId) ? { ...i, qty: Math.min(99, qty) } : i,
          );
    set({ ...state, cart });
  },
  remove(productId: string, optionId?: string) {
    shop.setQty(productId, optionId, 0);
  },
  clearCart() {
    set({ ...state, cart: [] });
  },
  toggleWishlist(productId: string) {
    const wishlist = state.wishlist.includes(productId)
      ? state.wishlist.filter((id) => id !== productId)
      : [...state.wishlist, productId];
    set({ ...state, wishlist });
  },
};

export function useShop() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
}

/** Resolve cart items against the current catalog, dropping ones that are no longer sold. */
export function cartLines(cart: CartItem[], products: Map<string, Product>) {
  return cart.flatMap((item) => {
    const product = products.get(item.productId);
    if (!product) return [];
    const price = unitPrice(product, item.optionId);
    if (price === undefined) return [];
    const option = product.options?.find((o) => o.id === item.optionId);
    return [{ ...item, product, option, price, total: price * item.qty }];
  });
}
