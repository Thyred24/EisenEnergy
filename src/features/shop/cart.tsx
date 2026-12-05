"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CatalogProduct } from "@/lib/services/catalog";
import { commerceConfig } from "@/lib/config";

export interface CartLine { productId: string; qty: number }
interface CartCtx {
  lines: (CartLine & { product: CatalogProduct })[];
  count: number;
  subtotal: number;
  hasUnbuyable: boolean;
  ready: boolean;
  add: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  catalog: CatalogProduct[];
  toast: string | null;
  notify: (msg: string) => void;
}

const Ctx = createContext<CartCtx | null>(null);
const KEY = "ee_cart_v1";

function readStorage(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const arr = raw ? (JSON.parse(raw) as CartLine[]) : [];
    return Array.isArray(arr) ? arr.filter((l) => typeof l.productId === "string" && Number.isFinite(l.qty) && l.qty > 0) : [];
  } catch { return []; }
}

export function CartProvider({ catalog, children }: { catalog: CatalogProduct[]; children: ReactNode }) {
  const [raw, setRaw] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { setRaw(readStorage()); setReady(true); }, []);
  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(raw)); } catch { /* depolama kapalı olabilir */ }
  }, [raw, ready]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setRaw(readStorage()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  }, []);

  const lines = useMemo(() => raw.flatMap((l) => {
    const product = catalog.find((p) => p.id === l.productId);
    return product ? [{ ...l, product }] : [];
  }), [raw, catalog]);

  const value: CartCtx = {
    lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    subtotal: lines.reduce((s, l) => s + (l.product.pricing.mode === "price" ? l.product.pricing.amount * l.qty : 0), 0),
    hasUnbuyable: lines.some((l) => l.product.pricing.mode !== "price" || l.product.stock === "out_of_stock"),
    ready,
    add: (productId, qty = 1) => {
      setRaw((r) => {
        const ex = r.find((l) => l.productId === productId);
        if (ex) return r.map((l) => (l.productId === productId ? { ...l, qty: Math.min(commerceConfig.maxQtyPerItem, l.qty + qty) } : l));
        return [...r, { productId, qty: Math.min(commerceConfig.maxQtyPerItem, qty) }];
      });
      setOpen(true);
    },
    setQty: (productId, qty) => setRaw((r) => (qty <= 0 ? r.filter((l) => l.productId !== productId) : r.map((l) => (l.productId === productId ? { ...l, qty: Math.min(commerceConfig.maxQtyPerItem, qty) } : l)))),
    remove: (productId) => setRaw((r) => r.filter((l) => l.productId !== productId)),
    clear: () => setRaw([]),
    open, setOpen, catalog, toast, notify,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart CartProvider içinde kullanılmalı");
  return c;
}
