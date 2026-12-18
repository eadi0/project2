"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DELIVERY_FEE, FREE_DELIVERY_ABOVE } from "./orders";
import type { Kit, Serves } from "./types";

export type CartLine = { slug: string; serves: Serves; qty: number };

// delivery rules live in orders.ts (a plain module, so server pages can read them too)
export { DELIVERY_FEE, FREE_DELIVERY_ABOVE } from "./orders";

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

/** Joins cart lines with catalog prices. Display only: the server recomputes totals. */
export function priceCart(lines: CartLine[], kits: Kit[]) {
  const rows = lines.flatMap((l) => {
    const kit = kits.find((k) => k.slug === l.slug);
    const variant = kit?.variants.find((v) => v.serves === l.serves);
    return kit && variant ? [{ ...l, kit, price: variant.price }] : [];
  });
  const subtotal = rows.reduce((s, r) => s + r.price * r.qty, 0);
  const delivery = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { rows, subtotal, delivery, total: subtotal + delivery };
}
