"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Serves } from "./types";

export type CartLine = { slug: string; serves: Serves; qty: number };

export const FREE_DELIVERY_ABOVE = 19900; // paise
export const DELIVERY_FEE = 2900; // paise

type Ctx = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  add: (slug: string, serves: Serves, qty?: number) => void;
  setQty: (slug: string, serves: Serves, qty: number) => void;
  remove: (slug: string, serves: Serves) => void;
  clear: () => void;
};

const CartContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "mk-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from localStorage after hydration
      if (raw) setLines(JSON.parse(raw));
    } catch {
      /* corrupted storage: start empty */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const setQty = useCallback((slug: string, serves: Serves, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((l) => !(l.slug === slug && l.serves === serves))
        : prev.map((l) => (l.slug === slug && l.serves === serves ? { ...l, qty: Math.min(qty, 20) } : l)),
    );
  }, []);

  const add = useCallback((slug: string, serves: Serves, qty = 1) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.slug === slug && l.serves === serves);
      if (existing) {
        return prev.map((l) => (l === existing ? { ...l, qty: Math.min(l.qty + qty, 20) } : l));
      }
      return [...prev, { slug, serves, qty }];
    });
  }, []);

  const remove = useCallback((slug: string, serves: Serves) => setQty(slug, serves, 0), [setQty]);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({ lines, ready, count: lines.reduce((n, l) => n + l.qty, 0), add, setQty, remove, clear }),
    [lines, ready, add, setQty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
