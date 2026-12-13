
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/admin/field";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import {
  checkoutSchema,
  emptyCheckout,
  type CheckoutInput,
} from "@/lib/checkout";
import { pageHead } from "@/lib/seo";
import { money, useSettings } from "@/lib/store";
import { enabledPaymentMethodConfigs } from "@/lib/payment-methods";

export const Route = createFileRoute("/_store/checkout")({
  head: () =>
    pageHead(
      "Checkout — ANOMIE",
      "Enter your contact details and choose an available payment method.",
    ),
  component: Checkout,
});

function Checkout() {
  const cart = useCart();
  const navigate = useNavigate();

  const {
    data: settings,
    isLoading: settingsLoading,
    error: settingsError,
  } = useSettings();

  const paymentMethods = enabledPaymentMethodConfigs(settings ?? {});

  const [form, setForm] = useState<CheckoutInput>(emptyCheckout);
  const [discountCode, setDiscountCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CheckoutInput, string>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [discountLoading, setDiscountLoading] = useState(false);
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const selectedPaymentMethod = paymentMethods.find(
    (method) => method.id === form.payment_method,
  );

  const set = (key: keyof CheckoutInput, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    const firstPaymentMethod = paymentMethods[0];

    if (
      firstPaymentMethod &&
      !paymentMethods.some((method) => method.id === form.payment_method)
    ) {
      setForm((current) => ({
        ...current,
        payment_method: firstPaymentMethod.id,
      }));
    }
  }, [form.payment_method, paymentMethods]);

  const applyDiscount = async () => {
    if (!discountCode.trim()) return;

    setDiscountLoading(true);

    const { data, error } = await supabase.rpc("check_discount", {
      _code: discountCode,
      _subtotal: cart.subtotal,
    });

    setDiscountLoading(false);

    if (error) {
      setDiscount(0);
      toast.error(
        "That discount code is invalid, expired, or no longer available.",
      );
      return;
    }

    setDiscount(Number(data));
    toast.success("Discount applied");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (settingsLoading || settingsError) {
      toast.error(
        "Checkout settings could not be verified. Please refresh and try again.",
      );
      return;
    }

    const selectedMethod = paymentMethods.find(
      (method) => method.id === form.payment_method,
    );

    if (!selectedMethod) {
      toast.error(
        "Please select an available payment method.",
      );
      return;
    }

    const parsed = checkoutSchema.safeParse(form);

    if (!parsed.success) {
      setErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [
            String(issue.path[0]),
            issue.message,
          ]),
        ),
      );
      toast.error("Please check your checkout details");
      return;
    }

    if (!cart.items.length) {
      toast.error("Your bag is empty");
      return;
    }

    setErrors({});
    setSubmitting(true);

    const payload = {
      ...parsed.data,
      payment_method: selectedMethod.id,
      discount_code: discount > 0 ? discountCode : "",
      idempotency_key: idempotencyKey,
      items: cart.items.map((item) => ({
        variant_id: item.variantId,
        quantity: item.quantity,
      })),
    };

    const { data, error } = await supabase.rpc("place_order", {
      _payload: payload,
    });

    setSubmitting(false);

    if (error) {
      toast.error(
        error.message || "Your order could not be placed. Please try again.",
      );
      return;
    }

    const result = data as {
      order_number: string;
      access_token: string;
    };

    cart.clear();

    await navigate({
      to: "/order/$number",
      params: { number: result.order_number },
      search: { token: result.access_token },
    });
  };

  if (!cart.items.length) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl">Your bag is empty</h1>
        <Button asChild className="mt-5">
          <Link to="/shop">Return to shop</Link>
        </Button>
      </div>
    );
  }

  const total = Math.max(0, cart.subtotal - discount);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-8 text-2xl">Checkout</h1>

      <form
        onSubmit={submit}
        className="grid gap-10 md:grid-cols-[1fr_340px]"
      >
        <div className="space-y-4">
          <h2 className="text-lg">Contact & shipping</h2>

          <Field label="Full name">
            <Input
              value={form.full_name}
              onChange={(e) => set("full_name", e.target.value)}
              autoComplete="name"
            />
            {errors.full_name && (
              <span className="text-xs text-destructive">
                {errors.full_name}
              </span>
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
              />
              {errors.email && (
                <span className="text-xs text-destructive">
                  {errors.email}
                </span>
              )}
            </Field>

            <Field label="Phone">
              <Input
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                autoComplete="tel"
              />
              {errors.phone && (
                <span className="text-xs text-destructive">
                  {errors.phone}
                </span>
              )}
            </Field>
          </div>

          <Field label="Shipping address">
            <Input
              value={form.address1}
              onChange={(e) => set("address1", e.target.value)}
              autoComplete="street-address"
            />
            {errors.address1 && (
              <span className="text-xs text-destructive">
                {errors.address1}
              </span>
            )}
          </Field>

          <Field label="Apartment, suite, etc. (optional)">
            <Input
              value={form.address2}
              onChange={(e) => set("address2", e.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City">
              <Input
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                autoComplete="address-level2"
              />
              {errors.city && (
                <span className="text-xs text-destructive">
                  {errors.city}
                </span>
              )}
            </Field>

            <Field label="State">
              <Input
                value={form.state}
                onChange={(e) => set("state", e.target.value)}
                autoComplete="address-level1"
              />
              {errors.state && (
                <span className="text-xs text-destructive">
                  {errors.state}
                </span>
              )}
            </Field>

            <Field label="ZIP code">
              <Input
                value={form.zip}
                onChange={(e) => set("zip", e.target.value)}
                autoComplete="postal-code"
              />
              {errors.zip && (
                <span className="text-xs text-destructive">
                  {errors.zip}
                </span>
              )}
            </Field>
          </div>

          <fieldset className="space-y-4 pt-4">
            <legend className="mb-3 text-lg">Payment method</legend>

            {settingsError ? (
              <p role="alert" className="text-sm text-destructive">
                Payment options could not be loaded. Refresh before placing
                your order.
              </p>
            ) : settingsLoading ? (
              <p role="status" className="text-sm text-muted-foreground">
                Loading available payment options…
              </p>
            ) : paymentMethods.length ? (
              <div className="grid grid-cols-2 gap-3">
                {paymentMethods.map((method) => (
                  <label
                    key={method.id}
                    className={`cursor-pointer border p-4 text-center text-sm ${
                      form.payment_method === method.id
                        ? "border-foreground bg-secondary"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={method.id}
                      checked={form.payment_method === method.id}
                      onChange={() => set("payment_method", method.id)}
                      className="sr-only"
                    />
                    {method.label}
                  </label>
                ))}
              </div>
            ) : (
              <p role="alert" className="text-sm text-destructive">
                No payment options are currently available. Please contact
                the store.
              </p>
            )}

            {selectedPaymentMethod?.instructions && (
              <div className="border p-4">
                <h3 className="mb-2 text-sm font-medium">
                  {selectedPaymentMethod.label} instructions
                </h3>
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
                  {selectedPaymentMethod.instructions}
                </p>
              </div>
            )}

            <p className="text-xs leading-5 text-muted-foreground">
              No payment is taken on this website. Follow the payment
              instructions provided by ANOMIE after your order is confirmed.
            </p>
          </fieldset>
        </div>

        <aside className="h-fit border p-5">
          <h2 className="mb-4 text-lg">Order summary</h2>

          <div className="space-y-4">
            {cart.items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-3 text-sm"
              >
                <div className="h-16 w-14 shrink-0 bg-white">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <p>{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[item.size, item.color].filter(Boolean).join(" / ")}
                    {" · "}Qty {item.quantity}
                  </p>
                </div>

                <span>{money(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="my-5 flex gap-2 border-t pt-5">
            <Input
              placeholder="Discount code"
              value={discountCode}
              onChange={(e) => {
                setDiscountCode(e.target.value.toUpperCase());
                setDiscount(0);
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={applyDiscount}
              disabled={discountLoading || !discountCode.trim()}
            >
              {discountLoading ? "Checking…" : "Apply"}
            </Button>
          </div>

          <div className="space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{money(cart.subtotal)}</span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>−{money(discount)}</span>
              </div>
            )}

            <div className="flex justify-between border-t pt-3 text-base">
              <span>Total</span>
              <span>{money(total)}</span>
            </div>
          </div>

          <Button
            type="submit"
            className="mt-5 w-full"
            disabled={
              submitting ||
              settingsLoading ||
              Boolean(settingsError) ||
              !selectedPaymentMethod
            }
          >
            {submitting ? "Placing order…" : "Place order"}
          </Button>

          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            You'll receive an order number and Instagram link next.
          </p>
        </aside>
      </form>
    </div>
  );
}

