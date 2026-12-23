"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  addLine,
  parseCart,
  removeLine,
  setLineQuantity,
  syncLines,
  type NewCartLine,
} from "@/lib/cart";
import { demoProducts } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import type { CartLine } from "@/lib/types";

type CartContextValue = {
  lines: CartLine[];
  /** False until the saved cart has been read from localStorage. */
  ready: boolean;
  addItem: (line: NewCartLine, quantity?: number) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  /** Re-reads prices and stock from the database. */
  refresh: () => Promise<void>;
  subtotalPaise: number;
  itemCount: number;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "storefront:cart";

// The cart lives in localStorage; this small store mirrors it in memory and
// keeps other open tabs in sync.
const EMPTY: CartLine[] = [];
let current: CartLine[] | null = null;
const listeners = new Set<() => void>();

function readCart(): CartLine[] {
  if (current === null) {
    try {
      current = parseCart(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      current = EMPTY; // storage blocked by the browser
    }
  }
  return current;
}

function writeCart(update: (lines: CartLine[]) => CartLine[]) {
  current = update(readCart());
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Storage full or blocked: the cart still works until the tab closes.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY && e.key !== null) return;
    current = null;
    notify();
  };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

const noopSubscribe = () => () => {};

export function CartProvider({ children }: { children: ReactNode }) {
  const lines = useSyncExternalStore(subscribe, readCart, () => EMPTY);
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const addItem = useCallback(
    (line: NewCartLine, quantity = 1) => writeCart((prev) => addLine(prev, line, quantity)),
    []
  );
  const removeItem = useCallback(
    (productId: string) => writeCart((prev) => removeLine(prev, productId)),
    []
  );
  const setQuantity = useCallback(
    (productId: string, quantity: number) =>
      writeCart((prev) => setLineQuantity(prev, productId, quantity)),
    []
  );
  const clear = useCallback(() => writeCart(() => EMPTY), []);

  const refresh = useCallback(async () => {
    const ids = readCart().map((l) => l.product_id);
    if (ids.length === 0) return;
    if (isDemoMode) {
      writeCart((prev) => syncLines(prev, demoProducts));
      return;
    }
    const { data, error } = await createClient()
      .from("products")
      .select("id, name, slug, price_paise, stock, images")
      .eq("is_active", true)
      .in("id", ids);
    if (error || !data) return; // keep what we have; the server re-checks at checkout
    writeCart((prev) => {
      const known = prev.filter((l) => ids.includes(l.product_id));
      const synced = syncLines(known, data);
      return prev.map((l) => synced.find((s) => s.product_id === l.product_id) ?? l);
    });
  }, []);

  const value = useMemo(
    () => ({
      lines,
      ready,
      addItem,
      removeItem,
      setQuantity,
      clear,
      refresh,
      subtotalPaise: lines.reduce((sum, l) => sum + l.price_paise * l.quantity, 0),
      itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    }),
    [lines, ready, addItem, removeItem, setQuantity, clear, refresh]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
