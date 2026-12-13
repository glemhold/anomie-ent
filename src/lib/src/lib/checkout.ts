
import { z } from "zod";

export const checkoutSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .refine(
      (value) => value.replace(/\D/g, "").length >= 10,
      "Enter a valid phone number",
    ),
  address1: z.string().trim().min(3, "Enter your shipping address"),
  address2: z.string(),
  city: z.string().trim().min(2, "Enter your city"),
  state: z.string().trim().min(2, "Enter your state"),
  zip: z.string().regex(/^\d{5}(-\d{4})?$/, "Enter a valid ZIP code"),
  payment_method: z
    .string()
    .trim()
    .min(1, "Choose a payment method")
    .max(50, "Invalid payment method"),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const emptyCheckout: CheckoutInput = {
  full_name: "",
  email: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  zip: "",
  payment_method: "",
};

