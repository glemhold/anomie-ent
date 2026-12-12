import { describe, expect, it } from "vitest";
import type { Variant } from "@/lib/store";
import { availableColors, availableSizes, findAvailableVariant } from "@/lib/product-variants";

const variants: Variant[] = [
  { id: "s-black", product_id: "shirt", size: "S", color: "Black", stock: 2 },
  { id: "m-black", product_id: "shirt", size: "M", color: "Black", stock: 0 },
  { id: "m-white", product_id: "shirt", size: "M", color: "White", stock: 3 },
];

describe("available product variations", () => {
  it("only exposes sizes with inventory", () => {
    expect(availableSizes(variants)).toEqual(["S", "M"]);
    expect(availableSizes(variants.filter((variant) => variant.color === "Black"))).toEqual(["S"]);
  });

  it("filters colors by the selected in-stock size", () => {
    expect(availableColors(variants, "S")).toEqual(["Black"]);
    expect(availableColors(variants, "M")).toEqual(["White"]);
  });

  it("never resolves an unavailable or mismatched variation", () => {
    expect(findAvailableVariant(variants, "M", "Black")).toBeUndefined();
    expect(findAvailableVariant(variants, "M", "White")?.id).toBe("m-white");
  });
});
