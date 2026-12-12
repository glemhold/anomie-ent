export const STOREFRONT_FONTS = [
  {
    value: "system",
    label: "Modern sans",
    family: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  { value: "editorial", label: "Editorial serif", family: "Georgia, 'Times New Roman', serif" },
  { value: "grotesk", label: "Classic sans", family: "Arial, Helvetica, sans-serif" },
  { value: "mono", label: "Monospace", family: "'Courier New', Courier, monospace" },
  { value: "humanist", label: "Humanist", family: "Verdana, Geneva, sans-serif" },
  { value: "classic", label: "Book serif", family: "Palatino, 'Book Antiqua', serif" },
] as const;

export const PAYMENT_METHODS = [
  { value: "cashapp", label: "Cash App" },
  { value: "zelle", label: "Zelle" },
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

export function storefrontFont(settings: Record<string, string> = {}) {
  return (
    STOREFRONT_FONTS.find((font) => font.value === settings["store_font"]) ?? STOREFRONT_FONTS[0]
  );
}

export function enabledPaymentMethods(settings: Record<string, string> = {}): PaymentMethod[] {
  const saved = settings["payment_methods"];
  if (saved === undefined) return PAYMENT_METHODS.map((method) => method.value);
  const supportedMethods: readonly string[] = PAYMENT_METHODS.map((method) => method.value);
  return [
    ...new Set(
      saved
        .split(",")
        .map((value) => value.trim())
        .filter((value): value is PaymentMethod => supportedMethods.includes(value)),
    ),
  ];
}

export function storeDesign(settings: Record<string, string> = {}) {
  const height = Number(settings["banner_height"] || 680);
  const columns = Number(settings["product_columns"] || 3);
  return {
    bannerHeight: Math.min(900, Math.max(300, Number.isFinite(height) ? height : 680)),
    columns: columns === 4 ? 4 : columns === 2 ? 2 : 3,
    bannerFit: settings["banner_fit"] === "cover" ? ("cover" as const) : ("contain" as const),
    showBanner: settings["show_banner"] !== "false",
    showProducts: settings["show_products"] !== "false",
    showBannerCopy: settings["show_banner_copy"] === "true",
    showPaymentMethods: settings["show_payment_methods"] === "true",
  };
}
