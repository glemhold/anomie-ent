import type { CartItem } from "./cart";

export function clampQuantity(quantity: number, maxStock: number) {
  return Math.max(1, Math.min(Math.trunc(quantity) || 1, maxStock, 20));
}

export function addCartItem(items: CartItem[], item: CartItem) {
  const existing = items.find((entry) => entry.variantId === item.variantId);
  if (existing) {
    return items.map((entry) =>
      entry.variantId === item.variantId
        ? { ...entry, quantity: clampQuantity(entry.quantity + item.quantity, item.maxStock) }
        : entry,
    );
  }
  return [...items, { ...item, quantity: clampQuantity(item.quantity, item.maxStock) }];
}

export function updateCartItem(items: CartItem[], variantId: string, quantity: number) {
  return items.map((item) =>
    item.variantId === variantId ? { ...item, quantity: clampQuantity(quantity, item.maxStock) } : item,
  );
}
