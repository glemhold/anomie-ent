
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_PAYMENT_METHODS,
  readPaymentMethods,
  serializePaymentMethods,
  type PaymentMethodConfig,
} from "@/lib/payment-methods";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

function createId(label: string, existing: PaymentMethodConfig[]) {
  const base =
    label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 35) || "custom-payment";

  let id = base;
  let number = 2;

  while (existing.some((method) => method.id === id)) {
    id = `${base}-${number}`;
    number += 1;
  }

  return id;
}

export function PaymentMethodEditor({ value, onChange }: Props) {
  const [newMethodName, setNewMethodName] = useState("");

  const methods = readPaymentMethods({
    payment_methods_config: value,
  });

  function publish(next: PaymentMethodConfig[]) {
    onChange(serializePaymentMethods(next));
  }

  function updateMethod(
    id: string,
    changes: Partial<PaymentMethodConfig>,
  ) {
    publish(
      methods.map((method) =>
        method.id === id ? { ...method, ...changes } : method,
      ),
    );
  }

  function addMethod() {
    const label = newMethodName.trim();

    if (!label) {
      toast.error("Enter a payment method name first.");
      return;
    }

    if (label.length > 60) {
      toast.error("Payment method names must be 60 characters or fewer.");
      return;
    }

    const next = [
      ...methods,
      {
        id: createId(label, methods),
        label,
        instructions: "",
        enabled: true,
      },
    ];

    publish(next);
    setNewMethodName("");
    toast.success(`${label} added. Publish your store changes to save it.`);
  }

  function deleteMethod(id: string) {
    if (methods.length <= 1) {
      toast.error("Keep at least one payment method.");
      return;
    }

    publish(methods.filter((method) => method.id !== id));
  }

  function toggleMethod(id: string, enabled: boolean) {
    const next = methods.map((method) =>
      method.id === id ? { ...method, enabled } : method,
    );

    if (!next.some((method) => method.enabled)) {
      toast.error("Keep at least one payment method enabled.");
      return;
    }

    publish(next);
  }

  function restoreDefaults() {
    publish(DEFAULT_PAYMENT_METHODS.map((method) => ({ ...method })));
    toast.success("Default Zelle and PayPal options restored.");
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-medium">Payment methods</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Add payment options and set the public instructions customers
          should follow after placing an order.
        </p>
      </div>

      {methods.map((method) => (
        <div key={method.id} className="space-y-3 border p-3">
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={method.enabled}
                onChange={(event) =>
                  toggleMethod(method.id, event.target.checked)
                }
              />
              Enabled
            </label>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`Delete ${method.label}`}
              onClick={() => deleteMethod(method.id)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Display name
            </label>
            <Input
              maxLength={60}
              value={method.label}
              onChange={(event) =>
                updateMethod(method.id, {
                  label: event.target.value,
                })
              }
              placeholder="Payment method name"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Public payment handle or instructions
            </label>
            <Textarea
              rows={3}
              maxLength={500}
              value={method.instructions}
              onChange={(event) =>
                updateMethod(method.id, {
                  instructions: event.target.value,
                })
              }
              placeholder="Enter the public payment handle or instructions customers should see."
            />
            <p className="mt-1 text-right text-[10px] text-muted-foreground">
              {method.instructions.length}/500 characters
            </p>
          </div>

          <p className="text-[10px] text-muted-foreground">
            Internal method ID: {method.id}
          </p>
        </div>
      ))}

      <div className="space-y-2 border-t pt-4">
        <label className="block text-xs font-medium">
          Add a custom payment method
        </label>

        <Input
          maxLength={60}
          value={newMethodName}
          onChange={(event) => setNewMethodName(event.target.value)}
          placeholder="Example: Bank transfer"
        />

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={addMethod}
        >
          <Plus className="h-4 w-4" />
          Add payment method
        </Button>
      </div>

      <Button
        type="button"
        variant="ghost"
        className="w-full"
        onClick={restoreDefaults}
      >
        Restore Zelle and PayPal defaults
      </Button>

      <p className="text-xs leading-5 text-muted-foreground">
        Changes are previews until you select Publish changes in the
        Store Editor. Never enter passwords, security codes, or private
        banking credentials here.
      </p>
    </div>
  );
}
