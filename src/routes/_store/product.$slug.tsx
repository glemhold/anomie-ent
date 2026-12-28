
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { pageHead } from "@/lib/seo";
import {
  effectivePrice,
  isSoldOut,
  money,
  sortedImages,
  useProduct,
} from "@/lib/store";
import { availableSizes, findAvailableVariant } from "@/lib/product-variants";

export const Route = createFileRoute("/_store/product/$slug")({
  head: () =>
    pageHead(
      "Product — ANOMIE",
      "View product details, choose your size, and add your item to your ANOMIE bag.",
    ),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: product, isLoading } = useProduct(slug);
  const { add, setOpen } = useCart();

  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    if (!product) return;

    setSize("");
    setQuantity(1);
    setImageIndex(0);
  }, [product]);

  const hasSizes =
    product?.product_variants.some((item) => item.size.trim()) ?? false;

  const sizes = useMemo(() => {
    return availableSizes(product?.product_variants ?? []);
  }, [product]);

  const variant = product
    ? findAvailableVariant(
        product.product_variants,
        hasSizes ? size : "",
        "",
      )
    : undefined;

  if (isLoading) {
    return <p className="p-8 text-sm">Loading…</p>;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-xl">Product not found</h1>
        <Button asChild variant="link" className="mt-4">
          <Link to="/shop">Back to shop</Link>
        </Button>
      </div>
    );
  }

  const images = sortedImages(product.product_images);
  const soldOut = isSoldOut(product);

  const selectSize = (nextSize: string) => {
    const nextVariant = findAvailableVariant(
      product.product_variants,
      nextSize,
      "",
    );

    if (nextVariant) {
      setSize(nextSize);
      setQuantity(1);
    }
  };

  const addToBag = () => {
    if (!variant || variant.stock < 1 || product.sold_out) return;

    add({
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      size: variant.size,
      color: variant.color,
      price: effectivePrice(product),
      image: images[0]?.url ?? null,
      quantity,
      maxStock: variant.stock,
    });

    toast.success("Added to your bag");
    setOpen(true);
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-2 md:gap-12">
      <div>
        <div className="aspect-square bg-white">
          {images[imageIndex] ? (
            <img
              src={images[imageIndex]?.url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : null}
        </div>

        {images.length > 1 ? (
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setImageIndex(index)}
                className={`h-20 w-20 shrink-0 border ${
                  index === imageIndex
                    ? "border-foreground"
                    : "border-transparent"
                }`}
                aria-label={`View ${image.label} image`}
              >
                <img
                  src={image.url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="md:py-4">
        <h1 className="text-2xl">{product.name}</h1>

        <p className="mt-3 text-lg">
          {product.sale_price != null ? (
            <span className="mr-2 text-sm text-muted-foreground line-through">
              {money(product.price)}
            </span>
          ) : null}
          {money(effectivePrice(product))}
        </p>

        <p className="mt-6 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
          {product.description}
        </p>

        {hasSizes ? (
          <div className="mt-7">
            <p className="mb-2 text-xs uppercase tracking-wider">Size</p>

            <div className="flex flex-wrap gap-2">
              {sizes.map((option) => (
                <Button
                  key={option}
                  type="button"
                  variant={size === option ? "default" : "outline"}
                  aria-pressed={size === option}
                  onClick={() => selectSize(option)}
                >
                  {option}
                </Button>
              ))}
            </div>

            {!sizes.length ? (
              <p className="text-xs text-muted-foreground">
                No sizes are currently available.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-6 flex items-center gap-3">
          <span className="text-xs uppercase tracking-wider">Quantity</span>

          <Button
            variant="outline"
            size="icon"
            onClick={() =>
              setQuantity((value) => Math.max(1, value - 1))
            }
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
          >
            <Minus />
          </Button>

          <span className="w-6 text-center text-sm">{quantity}</span>

          <Button
            variant="outline"
            size="icon"
            onClick={() =>
              setQuantity((value) =>
                Math.min(variant?.stock ?? 1, 20, value + 1),
              )
            }
            disabled={
              !variant ||
              quantity >= variant.stock ||
              quantity >= 20
            }
            aria-label="Increase quantity"
          >
            <Plus />
          </Button>
        </div>

        {variant && variant.stock > 0 && variant.stock <= 3 ? (
          <p className="mt-3 text-xs text-sale">
            Only {variant.stock} left in this variation.
          </p>
        ) : null}

        <Button
          className="mt-7 w-full"
          size="lg"
          disabled={soldOut || !variant || variant.stock < 1}
          onClick={addToBag}
        >
          {soldOut
            ? "Sold out"
            : hasSizes && !size
              ? "Select a size"
              : "Add to bag"}
        </Button>

        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          Place your order here, then contact @anomie_ent on Instagram to
          arrange payment and shipping.
        </p>
      </div>
    </div>
  );
}
