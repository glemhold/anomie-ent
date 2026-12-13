
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bookmark, Check, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  effectivePrice,
  isSoldOut,
  money,
  sortedImages,
  usePublicProducts,
  type ProductFull,
} from "@/lib/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_store/style")({
  head: () =>
    pageHead(
      "STYLE — ANOMIE",
      "Discover ANOMIE outfits, build your own looks, and save your favorite combinations.",
    ),
  component: StylePage,
});

type Slot = "top" | "bottom" | "shoes" | "accessories";

type Outfit = Record<Slot, string | null>;

type SavedStyle = {
  id: string;
  name: string;
  outfit: Outfit;
  createdAt: number;
};

const STORAGE_KEY = "anomie_style_saved_v1";

const slots: { id: Slot; label: string }[] = [
  { id: "top", label: "Top" },
  { id: "bottom", label: "Bottoms" },
  { id: "shoes", label: "Shoes" },
  { id: "accessories", label: "Accessories" },
];

const emptyOutfit: Outfit = {
  top: null,
  bottom: null,
  shoes: null,
  accessories: null,
};

function StylePage() {
  const { data: products = [], isLoading, error } = usePublicProducts();

  const [activeSlot, setActiveSlot] = useState<Slot>("top");
  const [outfit, setOutfit] = useState<Outfit>(emptyOutfit);
  const [saved, setSaved] = useState<SavedStyle[]>([]);
  const [styleName, setStyleName] = useState("");
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const parsed: unknown = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          setSaved(
            parsed.filter(
              (item): item is SavedStyle =>
                Boolean(
                  item &&
                    typeof item.id === "string" &&
                    typeof item.name === "string" &&
                    item.outfit &&
                    typeof item.outfit === "object",
                ),
            ),
          );
        }
      }
    } catch {
      setSaved([]);
    }

    setStorageReady(true);
  }, []);

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const selectedProducts = slots
    .map((slot) =>
      outfit[slot.id]
        ? productById.get(outfit[slot.id]!)
        : undefined,
    )
    .filter((product): product is ProductFull => Boolean(product));

  const total = selectedProducts.reduce(
    (sum, product) => sum + effectivePrice(product),
    0,
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const text = [
        product.name,
        product.description,
        ...(product.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();

      if (activeSlot === "top") {
        return /shirt|tee|hoodie|sweatshirt|tank|top|polo|jacket|sweater/.test(
          text,
        );
      }

      if (activeSlot === "bottom") {
        return /pant|short|jean|trouser|bottom|skirt/.test(text);
      }

      if (activeSlot === "shoes") {
        return /shoe|sneaker|boot|footwear|slide/.test(text);
      }

      return /hat|cap|bag|belt|accessor|chain|beanie|sock/.test(text);
    });
  }, [products, activeSlot]);

  function addProduct(product: ProductFull) {
    if (isSoldOut(product)) return;

    setOutfit((current) => ({
      ...current,
      [activeSlot]: product.id,
    }));
  }

  function removeProduct(slot: Slot) {
    setOutfit((current) => ({
      ...current,
      [slot]: null,
    }));
  }

  function saveOutfit() {
    if (!selectedProducts.length) return;

    const entry: SavedStyle = {
      id: crypto.randomUUID(),
      name: styleName.trim() || `My ANOMIE look ${saved.length + 1}`,
      outfit: { ...outfit },
      createdAt: Date.now(),
    };

    const next = [entry, ...saved];

    setSaved(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setStyleName("");
  }

  function deleteSaved(id: string) {
    const next = saved.filter((item) => item.id !== id);

    setSaved(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function loadSaved(item: SavedStyle) {
    setOutfit(item.outfit);
    setActiveSlot("top");

    document.getElementById("outfit-builder")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  return (
    <div className="min-h-screen">
      {/* HERO / MODEL IMAGE */}
      <section className="relative overflow-hidden bg-[#e9e5df] text-[#171717]">
        <img
          src="/images/27498C74-032C-481B-A862-FF51AFB5084D.png"
          alt="ANOMIE STYLE models wearing the collection"
          className="h-[65vh] min-h-[420px] max-h-[760px] w-full object-cover object-center"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-6 pb-8 pt-24 text-white sm:px-12">
          <p className="text-[10px] uppercase tracking-[0.4em]">
            ANOMIE_ENT / STYLE
          </p>

          <h1 className="mt-3 text-5xl font-light tracking-tight sm:text-7xl">
            Find your uniform.
          </h1>

          <p className="mt-3 max-w-md text-sm text-white/85">
            Explore the look. Build your outfit. Make it yours.
          </p>

          <a
            href="#outfit-builder"
            className="mt-6 inline-flex items-center gap-2 border border-white px-5 py-3 text-xs uppercase tracking-widest transition hover:bg-white hover:text-black"
          >
            Build an outfit <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* INSPIRATION */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
              01 / Inspiration
            </p>

            <h2 className="mt-2 text-3xl font-light sm:text-4xl">
              The ANOMIE look
            </h2>
          </div>

          <Link
            to="/shop"
            className="text-xs underline underline-offset-4"
          >
            Shop the collection
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="relative overflow-hidden bg-[#e9e5df]">
            <img
              src="/images/27498C74-032C-481B-A862-FF51AFB5084D.png"
              alt="ANOMIE outfit inspiration"
              className="aspect-[4/5] w-full object-cover"
            />

            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-5 text-white">
              <p className="text-xs uppercase tracking-[0.25em]">
                Everyday uniform
              </p>

              <p className="mt-1 text-2xl font-light">
                Simple. Intentional.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center border-y py-10 sm:px-10">
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
              Style is personal
            </p>

            <h3 className="mt-4 text-3xl font-light leading-tight sm:text-5xl">
              Wear what feels like you.
            </h3>

            <p className="mt-5 max-w-sm text-sm leading-6 text-muted-foreground">
              Start with the pieces you like. Put them together. Create a look
              that is your own.
            </p>

            <a
              href="#outfit-builder"
              className="mt-8 inline-flex items-center gap-2 text-xs uppercase tracking-widest underline underline-offset-4"
            >
              Create your look <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* OUTFIT BUILDER */}
      <section
        id="outfit-builder"
        className="border-y bg-muted/20 px-4 py-14 sm:py-20"
      >
        <div className="mx-auto max-w-6xl">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            02 / Outfit builder
          </p>

          <h2 className="mt-2 text-3xl font-light sm:text-4xl">
            Put it together.
          </h2>

          <p className="mt-3 max-w-lg text-sm text-muted-foreground">
            Choose pieces from the current ANOMIE collection to build your
            outfit.
          </p>

          <div className="mt-8 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
            {/* SELECTED OUTFIT */}
            <div className="border bg-background p-5 sm:p-7">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-light">Your outfit</h3>

                <button
                  type="button"
                  onClick={() => setOutfit(emptyOutfit)}
                  className="text-[10px] uppercase tracking-widest underline"
                >
                  Clear all
                </button>
              </div>

              <div className="mt-6 space-y-3">
                {slots.map((slot) => {
                  const product = outfit[slot.id]
                    ? productById.get(outfit[slot.id]!)
                    : undefined;

                  const image = product
                    ? sortedImages(product.product_images)[0]
                    : undefined;

                  return (
                    <div
                      key={slot.id}
                      className={`flex items-center gap-3 border p-3 ${
                        activeSlot === slot.id ? "border-foreground" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveSlot(slot.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <div className="h-16 w-14 shrink-0 bg-muted">
                          {image ? (
                            <img
                              src={image.url}
                              alt={product?.name ?? ""}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-lg text-muted-foreground">
                              +
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                            {slot.label}
                          </p>

                          <p className="mt-1 truncate text-sm">
                            {product?.name ?? "Choose a piece"}
                          </p>

                          {product ? (
                            <p className="mt-1 text-xs">
                              {money(effectivePrice(product))}
                            </p>
                          ) : null}
                        </div>
                      </button>

                      {product ? (
                        <button
                          type="button"
                          onClick={() => removeProduct(slot.id)}
                          aria-label={`Remove ${slot.label}`}
                          className="p-2 text-muted-foreground hover:text-foreground"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Select
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 border-t pt-5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Outfit total
                  </span>

                  <span>{money(total)}</span>
                </div>

                <div className="mt-5 space-y-2">
                  <Input
                    value={styleName}
                    onChange={(event) => setStyleName(event.target.value)}
                    placeholder="Name your outfit (optional)"
                    maxLength={50}
                  />

                  <Button
                    className="w-full"
                    onClick={saveOutfit}
                    disabled={!selectedProducts.length || !storageReady}
                  >
                    <Bookmark className="mr-2 h-4 w-4" />
                    Save this outfit
                  </Button>
                </div>
              </div>
            </div>

            {/* PRODUCT SELECTOR */}
            <div>
              <div className="flex flex-wrap gap-2">
                {slots.map((slot) => (
                  <Button
                    key={slot.id}
                    type="button"
                    size="sm"
                    variant={
                      activeSlot === slot.id ? "default" : "outline"
                    }
                    onClick={() => setActiveSlot(slot.id)}
                  >
                    {slot.label}
                  </Button>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  Showing products for:{" "}
                  <span className="font-medium text-foreground">
                    {slots.find((slot) => slot.id === activeSlot)?.label}
                  </span>
                </p>

                <Link to="/shop" className="text-xs underline">
                  View shop
                </Link>
              </div>

              {isLoading ? (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  Loading products…
                </p>
              ) : error ? (
                <p className="py-16 text-center text-sm text-destructive">
                  Products could not be loaded. Please try again later.
                </p>
              ) : filteredProducts.length ? (
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {filteredProducts.map((product) => {
                    const image = sortedImages(product.product_images)[0];
                    const soldOut = isSoldOut(product);
                    const selected = outfit[activeSlot] === product.id;

                    return (
                      <div key={product.id} className="min-w-0">
                        <button
                          type="button"
                          disabled={soldOut}
                          onClick={() => addProduct(product)}
                          className="group block w-full text-left disabled:opacity-50"
                        >
                          <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                            {image ? (
                              <img
                                src={image.url}
                                alt={product.name}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                                No image
                              </div>
                            )}

                            <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-background text-foreground">
                              {selected ? (
                                <Check className="h-4 w-4" />
                              ) : (
                                <Plus className="h-4 w-4" />
                              )}
                            </span>

                            {soldOut ? (
                              <span className="absolute left-2 top-2 bg-background px-2 py-1 text-[9px] uppercase">
                                Sold out
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-2 truncate text-xs">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {money(effectivePrice(product))}
                          </p>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 border-y py-14 text-center">
                  <p className="text-sm">
                    No matching products in this category.
                  </p>

                  <p className="mt-2 text-xs text-muted-foreground">
                    You can still browse all products in the shop.
                  </p>

                  <Link
                    to="/shop"
                    className="mt-4 inline-block text-xs underline"
                  >
                    Browse all products
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SAVED STYLES */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
              03 / Saved styles
            </p>

            <h2 className="mt-2 text-3xl font-light">
              Your looks.
            </h2>
          </div>

          <span className="text-xs text-muted-foreground">
            {saved.length} saved
          </span>
        </div>

        {!saved.length ? (
          <div className="mt-7 border-y py-12 text-center">
            <Bookmark className="mx-auto h-5 w-5 text-muted-foreground" />

            <p className="mt-3 text-sm">
              Your saved outfits will appear here.
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Build a look and save it to keep it on this device.
            </p>
          </div>
        ) : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((item) => {
              const savedProducts = slots
                .map((slot) =>
                  item.outfit[slot.id]
                    ? productById.get(item.outfit[slot.id]!)
                    : undefined,
                )
                .filter(
                  (product): product is ProductFull => Boolean(product),
                );

              const firstImage = savedProducts
                .map(
                  (product) =>
                    sortedImages(product.product_images)[0],
                )
                .find(Boolean);

              return (
                <div key={item.id} className="border">
                  <div className="grid grid-cols-2 gap-1 bg-muted p-1">
                    {savedProducts.slice(0, 4).map((product) => {
                      const image = sortedImages(
                        product.product_images,
                      )[0];

                      return (
                        <div
                          key={product.id}
                          className="aspect-square bg-background"
                        >
                          {image ? (
                            <img
                              src={image.url}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                      );
                    })}

                    {!firstImage ? (
                      <div className="col-span-2 flex aspect-video items-center justify-center text-xs">
                        Saved outfit
                      </div>
                    ) : null}
                  </div>

                  <div className="p-4">
                    <p className="text-sm">{item.name}</p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {savedProducts.length} pieces
                    </p>

                    <div className="mt-4 flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => loadSaved(item)}
                      >
                        Edit outfit
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => deleteSaved(item.id)}
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
