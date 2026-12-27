
import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "./product-card";
import {
  enabledPaymentMethods,
  PAYMENT_METHODS,
  storeDesign,
} from "@/lib/store-design";
import { StoreVideo } from "./store-media";
import type { ProductFull } from "@/lib/store";
import { usePublicCollections } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

function parseProductIds(value?: string): string[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function Homepage({
  settings = {},
  products = [],
  loading = false,
  editing = false,
  onSelect,
  productError,
}: {
  settings?: Record<string, string>;
  products?: ProductFull[];
  loading?: boolean;
  editing?: boolean;
  onSelect?: (section: "banner" | "products") => void;
  productError?: string;
}) {
  const design = storeDesign(settings);
  const paymentMethods = enabledPaymentMethods(settings);
  const hasBanner = Boolean(settings["hero_image"]);
  const bannerHasCopy =
    design.showBannerCopy &&
    (settings["hero_title"] || settings["hero_subtitle"]);

  // Latest Arrivals display limit.
  // Defaults to 6 and allows a maximum of 24.
  const latestArrivalsLimit = Math.min(
    24,
    Math.max(
      1,
      Number.parseInt(settings["latest_arrivals_limit"] || "6", 10) || 6
    )
  );

  // Owner-selected products receive priority.
  const manuallyIncludedIds = parseProductIds(
    settings["latest_arrivals_included_ids"]
  );

  // Excluded products are never automatically selected.
  const excludedIds = new Set(
    parseProductIds(settings["latest_arrivals_excluded_ids"])
  );

  // Only published products passed into this component are eligible.
  const productsById = new Map(
    products.map((product) => [product.id, product])
  );

  // Keep the owner's manual selection order and avoid duplicates.
  const manualProducts = manuallyIncludedIds
    .map((id) => productsById.get(id))
    .filter((product): product is ProductFull => Boolean(product))
    .slice(0, latestArrivalsLimit);

  const manualIds = new Set(manualProducts.map((product) => product.id));

  // Fill remaining spaces with newest eligible published products.
  const automaticProducts = [...products]
    .filter(
      (product) =>
        !manualIds.has(product.id) &&
        !excludedIds.has(product.id)
    )
    .sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime();
      const dateB = new Date(b.created_at || 0).getTime();
      return dateB - dateA;
    })
    .slice(0, Math.max(0, latestArrivalsLimit - manualProducts.length));

  const latestArrivalsProducts = [
    ...manualProducts,
    ...automaticProducts,
  ];

  const {
    data: collections = [],
    isLoading: collectionsLoading,
  } = usePublicCollections();

  const { data: collectionLinks = [] } = useQuery({
    queryKey: ["homepage-collection-links"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_collections")
        .select("product_id, collection_id, position")
        .order("position");

      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="anomie-home">
      {design.showBanner && (hasBanner || editing) && (
        <section className="relative bg-background">
          {hasBanner ? (
            <img
              src={settings["hero_image"]}
              alt="ANOMIE homepage banner"
              width={1600}
              height={1000}
              fetchPriority="high"
              className="mx-auto w-full"
              style={{
                height: design.bannerHeight,
                maxHeight: "75vh",
                minHeight: 300,
                objectFit: design.bannerFit,
              }}
            />
          ) : (
            <div
              className="flex items-center justify-center border-y bg-muted text-sm text-muted-foreground"
              style={{
                height: design.bannerHeight,
                maxHeight: "75vh",
                minHeight: 300,
              }}
            >
              No banner uploaded. Choose an image in the Store editor.
            </div>
          )}

          {hasBanner &&
            (bannerHasCopy ||
              (design.showPaymentMethods && paymentMethods.length > 0)) && (
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/50 via-transparent to-transparent p-6 text-white sm:p-10">
                <div className="max-w-xl">
                  {design.showBannerCopy && settings["hero_title"] && (
                    <h2 className="text-3xl sm:text-5xl">
                      {settings["hero_title"]}
                    </h2>
                  )}
                  {design.showBannerCopy && settings["hero_subtitle"] && (
                    <p className="mt-2 text-sm sm:text-base">
                      {settings["hero_subtitle"]}
                    </p>
                  )}
                  {design.showPaymentMethods && paymentMethods.length > 0 && (
                    <p className="mt-4 text-xs">
                      Payment options:{" "}
                      {PAYMENT_METHODS.filter((method) =>
                        paymentMethods.includes(method.value)
                      )
                        .map((method) => method.label)
                        .join(" · ")}
                    </p>
                  )}
                </div>
              </div>
            )}

          {editing && (
            <button
              type="button"
              onClick={() => onSelect?.("banner")}
              className="absolute left-4 top-4 border bg-background px-3 py-2 text-xs shadow-sm"
            >
              Edit banner
            </button>
          )}
        </section>
      )}

      <StoreVideo
        url={settings["video_url"]}
        placement={settings["video_placement"]}
        activePlacement="home"
      />

      {settings["promo"] && (
        <div className="bg-primary px-3 py-2 text-center text-[11px] text-primary-foreground">
          {settings["promo"]}
        </div>
      )}

      {design.showProducts && (
        <section className="mx-auto max-w-6xl px-4 py-10">
          <div className="mb-6 flex items-end justify-between gap-3">
            <h1 className="text-xl lowercase">
              {settings["home_heading"] ?? "latest drop"}
            </h1>
            {editing ? (
              <button
                type="button"
                className="text-xs underline"
                onClick={() => onSelect?.("products")}
              >
                Edit product grid
              </button>
            ) : (
              <Link
                to="/shop"
                className="text-xs underline underline-offset-4"
              >
                Shop all
              </Link>
            )}
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : productError ? (
            <div className="border-y py-12 text-center">
              <p className="text-sm text-destructive">
                Products could not be loaded.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {productError}
              </p>
            </div>
          ) : !products.length ? (
            <div className="border-y py-16 text-center">
              <p className="text-sm text-muted-foreground">
                No published products are currently available.
              </p>
              {editing && (
                <Link
                  to="/admin/products"
                  className="mt-4 inline-block text-sm underline"
                >
                  Manage products
                </Link>
              )}
            </div>
          ) : (
            <div
              className="anomie-product-grid grid grid-cols-2 gap-x-4 gap-y-8"
              data-testid="homepage-product-grid"
              style={
                { "--catalog-columns": design.columns } as CSSProperties
              }
            >
              {latestArrivalsProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Custom homepage sections from the Owner Panel Collections manager */}
      {!collectionsLoading &&
        collections
          .filter(
            (collection) =>
              collection.published && collection.show_on_homepage
          )
          .map((collection) => {
            const productIds = collectionLinks
              .filter((link) => link.collection_id === collection.id)
              .sort((a, b) => a.position - b.position)
              .map((link) => link.product_id);

            const sectionProducts = productIds
              .map((id) => products.find((product) => product.id === id))
              .filter(
                (product): product is ProductFull => Boolean(product)
              );

            if (!sectionProducts.length) return null;

            return (
              <section
                key={collection.id}
                className="mx-auto max-w-6xl px-4 py-10"
              >
                <div className="mb-6 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl lowercase">
                      {collection.name}
                    </h2>
                    {collection.description && (
                      <p className="mt-2 max-w-xl text-xs text-muted-foreground">
                        {collection.description}
                      </p>
                    )}
                  </div>

                  <Link
                    to="/collections/$slug"
                    params={{ slug: collection.slug }}
                    className="shrink-0 text-xs underline underline-offset-4"
                  >
                    View all
                  </Link>
                </div>

                {collection.cover_url && (
                  <Link
                    to="/collections/$slug"
                    params={{ slug: collection.slug }}
                    className="mb-6 block overflow-hidden"
                  >
                    <img
                      src={collection.cover_url}
                      alt={collection.name}
                      className="max-h-72 w-full object-cover"
                      loading="lazy"
                    />
                  </Link>
                )}

                <div
                  className="anomie-product-grid grid grid-cols-2 gap-x-4 gap-y-8"
                  style={
                    { "--catalog-columns": design.columns } as CSSProperties
                  }
                >
                  {sectionProducts.map((product) => (
                    <ProductCard
                      key={`${collection.id}-${product.id}`}
                      product={product}
                    />
                  ))}
                </div>
              </section>
            );
          })}
    </div>
  );
}
