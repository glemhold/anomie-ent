import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartItem = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  size: string;
  color: string;
  price: number;
  image: string | null;
  quantity: number;
  maxStock: number;
};

type CartCtx = {
  items: CartItem[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (o: boolean) => void;
  add: (item: CartItem) => void;
  update: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "anomie-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, loaded]);

  const value = useMemo<CartCtx>(() => {
    const clamp = (q: number, max: number) => Math.max(1, Math.min(q, max, 20));
    return {
      items,
      open,
      setOpen,
      count: items.reduce((s, i) => s + i.quantity, 0),
      subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0),
      add: (item) =>
        setItems((prev) => {
          const ex = prev.find((p) => p.variantId === item.variantId);
          if (ex)
            return prev.map((p) =>
              p.variantId === item.variantId ? { ...p, quantity: clamp(p.quantity + item.quantity, item.maxStock) } : p,
            );
          return [...prev, { ...item, quantity: clamp(item.quantity, item.maxStock) }];
        }),
      update: (id, qty) =>
        setItems((prev) => prev.map((p) => (p.variantId === id ? { ...p, quantity: clamp(qty, p.maxStock) } : p))),
      remove: (id) => setItems((prev) => prev.filter((p) => p.variantId !== id)),
      clear: () => setItems([]),
    };
  }, [items, open]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
