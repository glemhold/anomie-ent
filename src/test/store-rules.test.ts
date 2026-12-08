import { describe, expect, it } from "vitest";
import { checkoutSchema } from "@/lib/checkout";
import { addCartItem, updateCartItem } from "@/lib/cart-utils";
import type { CartItem } from "@/lib/cart";

const checkout = { full_name: "Alex Test", email: "alex@example.com", phone: "2125550123", address1: "123 Test Street", address2: "", city: "New York", state: "NY", zip: "10001", payment_method: "cashapp" };
const item: CartItem = { variantId: "v1", productId: "p1", slug: "shirt", name: "Shirt", size: "M", color: "Black", price: 40, image: null, quantity: 1, maxStock: 3 };

describe("Checkout rules", () => {
  it("accepts Cash App orders", () => expect(checkoutSchema.safeParse(checkout).success).toBe(true));
  it("accepts Zelle orders", () => expect(checkoutSchema.safeParse({ ...checkout, payment_method: "zelle" }).success).toBe(true));
  it("rejects other payment methods", () => expect(checkoutSchema.safeParse({ ...checkout, payment_method: "card" }).success).toBe(false));
  it("requires the full customer name", () => expect(checkoutSchema.safeParse({ ...checkout, full_name: "" }).success).toBe(false));
  it("requires a valid email", () => expect(checkoutSchema.safeParse({ ...checkout, email: "invalid" }).success).toBe(false));
  it("requires a phone number", () => expect(checkoutSchema.safeParse({ ...checkout, phone: "" }).success).toBe(false));
  it("requires a shipping address", () => expect(checkoutSchema.safeParse({ ...checkout, address1: "" }).success).toBe(false));
  it("allows an optional apartment", () => expect(checkoutSchema.safeParse({ ...checkout, address2: "Unit 5" }).success).toBe(true));
  it("requires a city", () => expect(checkoutSchema.safeParse({ ...checkout, city: "" }).success).toBe(false));
  it("requires a state", () => expect(checkoutSchema.safeParse({ ...checkout, state: "" }).success).toBe(false));
  it("requires a valid ZIP", () => expect(checkoutSchema.safeParse({ ...checkout, zip: "invalid" }).success).toBe(false));
});
describe("Cart inventory rules", () => {
  it("merges repeated additions of the same variation", () => expect(addCartItem([item], item)).toEqual([{ ...item, quantity: 2 }]));
  it("does not allow additions beyond available inventory", () => expect(addCartItem([{ ...item, quantity: 3 }], item)).toEqual([{ ...item, quantity: 3 }]));
  it("does not allow quantity updates beyond inventory", () => expect(updateCartItem([item], "v1", 9)).toEqual([{ ...item, quantity: 3 }]));
  it("keeps different variations separate", () => expect(addCartItem([item], { ...item, variantId: "v2", size: "L" })).toHaveLength(2));
});
