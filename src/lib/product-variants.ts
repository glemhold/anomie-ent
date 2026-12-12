import type { Variant } from "@/lib/store";

export const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] as const;

export function availableSizes(variants: Variant[]) {
  const available = new Set(
    variants
      .filter((variant) => variant.stock > 0)
      .map((variant) => variant.size)
      .filter(Boolean),
  );
  return [
    ...APPAREL_SIZES.filter((size) => available.has(size)),
    ...[...available].filter((size) => !(APPAREL_SIZES as readonly string[]).includes(size)),
  ];
}

export function availableColors(variants: Variant[], size?: string) {
  return [
    ...new Set(
      variants
        .filter((variant) => variant.stock > 0 && (!size || variant.size === size))
        .map((variant) => variant.color)
        .filter(Boolean),
    ),
  ];
}

export function findAvailableVariant(variants: Variant[], size: string, color: string) {
  return variants.find(
    (variant) =>
      variant.stock > 0 && (!size || variant.size === size) && (!color || variant.color === color),
  );
}
