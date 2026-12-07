import { Link } from "@tanstack/react-router";
import { effectivePrice, isSoldOut, money, sortedImages, type ProductFull } from "@/lib/store";

export function ProductCard({ product }: { product: ProductFull }) {
  const image = sortedImages(product.product_images)[0];
  const soldOut = isSoldOut(product);
  return (
    <div className="group min-w-0">
      <Link to="/product/$slug" params={{ slug: product.slug }} className="block">
        <div className="relative aspect-square overflow-hidden bg-muted">
          {image ? (
            <img
              src={image.url}
              alt={product.name}
              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No image</div>
          )}
          {soldOut ? (
            <span className="absolute left-2 top-2 bg-primary px-2 py-1 text-[10px] uppercase tracking-wider text-primary-foreground">
              Sold out
            </span>
          ) : null}
        </div>
        <p className="mt-3 text-sm leading-snug">{product.name}</p>
        <p className="mt-1 text-sm">
          {product.sale_price != null ? (
            <span className="mr-2 text-xs text-muted-foreground line-through">{money(product.price)}</span>
          ) : null}
          {money(effectivePrice(product))}
        </p>
      </Link>
    </div>
  );
}
