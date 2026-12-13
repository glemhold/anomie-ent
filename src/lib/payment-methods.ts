
export type PaymentMethodConfig = {
  id: string;
  label: string;
  instructions: string;
  enabled: boolean;
};

export const PAYMENT_METHODS_SETTING_KEY = "payment_methods_config";

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: "zelle",
    label: "Zelle",
    instructions: "",
    enabled: true,
  },
  {
    id: "paypal",
    label: "PayPal",
    instructions: "",
    enabled: true,
  },
];

function isPaymentMethod(value: unknown): value is PaymentMethodConfig {
  if (!value || typeof value !== "object") return false;

  const method = value as Record<string, unknown>;

  return (
    typeof method.id === "string" &&
    /^[a-z0-9_-]{1,50}$/.test(method.id) &&
    typeof method.label === "string" &&
    typeof method.instructions === "string" &&
    typeof method.enabled === "boolean"
  );
}

export function readPaymentMethods(
  settings: Record<string, string> = {},
): PaymentMethodConfig[] {
  const saved = settings[PAYMENT_METHODS_SETTING_KEY];

  if (!saved) {
    return DEFAULT_PAYMENT_METHODS.map((method) => ({ ...method }));
  }

  try {
    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed) || !parsed.every(isPaymentMethod)) {
      return DEFAULT_PAYMENT_METHODS.map((method) => ({ ...method }));
    }

    const unique = new Map<string, PaymentMethodConfig>();

    for (const method of parsed) {
      if (!unique.has(method.id)) {
        unique.set(method.id, {
          id: method.id,
          label: method.label.trim().slice(0, 60),
          instructions: method.instructions.slice(0, 500),
          enabled: method.enabled,
        });
      }
    }

    return [...unique.values()];
  } catch {
    return DEFAULT_PAYMENT_METHODS.map((method) => ({ ...method }));
  }
}

export function enabledPaymentMethodConfigs(
  settings: Record<string, string> = {},
): PaymentMethodConfig[] {
  return readPaymentMethods(settings).filter((method) => method.enabled);
}

export function findPaymentMethod(
  settings: Record<string, string> = {},
  id: string,
): PaymentMethodConfig | undefined {
  return readPaymentMethods(settings).find((method) => method.id === id);
}

export function serializePaymentMethods(
  methods: PaymentMethodConfig[],
): string {
  return JSON.stringify(methods);
}
