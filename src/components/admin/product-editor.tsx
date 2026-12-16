

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "./field";
import { MediaPicker } from "./media-picker";
import { ProductCategoryAssignment } from "./product-category-assignment";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  slugify,
  sortedImages,
  type ProductFull,
  type Collection,
} from "@/lib/store";
import { APPAREL_SIZES } from "@/lib/product-variants";

type DraftVariant = {
  id: string;
  size: string;
  color: string;
  stock: number;
};

type DraftImage = {
  id: string;
  url: string;
  label: string;
  is_primary: boolean;
  position: number;
};

type StyleCategory = "tops" | "bottoms" | "shoes" | "accessories";

type DraftStyleAsset = {
  image_url: string;
  category: StyleCategory;
  enabled: boolean;
  default_x: number;
  default_y: number;
  default_width: number;
  default_height: number;
  default_rotation: number;
};

const emptyStyleAsset = (): DraftStyleAsset => ({
  image_url: "",
  category: "tops",
  enabled: true,
  default_x: 50,
  default_y: 50,
  default_width: 46,
  default_height: 34,
  default_rotation: 0,
});

function makeStyleDraft(
  asset?: ProductFull["product_style_assets"][number]
): DraftStyleAsset {
  if (!asset) return emptyStyleAsset();

  return {
    image_url: asset.image_url ?? "",
    category: asset.category as StyleCategory,
    enabled: asset.enabled ?? true,
    default_x: Number(asset.default_x ?? 50),
    default_y: Number(asset.default_y ?? 50),
    default_width: Number(asset.default_width ?? 46),
    default_height: Number(asset.default_height ?? 34),
    default_rotation: Number(asset.default_rotation ?? 0),
  };
}

export function ProductEditor({
  product,
  collections,
  memberships,
  onSaved,
}: {
  product: ProductFull | null;
  collections: Collection[];
  memberships: string[];
  onSaved: () => void;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(String(product?.price ?? ""));
  const [salePrice, setSalePrice] = useState(
    product?.sale_price == null ? "" : String(product.sale_price)
  );
  const [published, setPublished] = useState(product?.published ?? false);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [soldOut, setSoldOut] = useState(product?.sold_out ?? false);
  const [tags, setTags] = useState(product?.tags.join(", ") ?? "");
  const [start, setStart] = useState(
    product?.available_from?.slice(0, 16) ?? ""
  );
  const [end, setEnd] = useState(
    product?.available_until?.slice(0, 16) ?? ""
  );

  const [variants, setVariants] = useState<DraftVariant[]>(
    product?.product_variants.map((v) => ({ ...v })) ?? [
      { id: crypto.randomUUID(), size: "", color: "", stock: 0 },
    ]
  );

  const [images, setImages] = useState<DraftImage[]>(
    product ? sortedImages(product.product_images) : []
  );

  const [maleStyle, setMaleStyle] = useState<DraftStyleAsset>(() =>
    makeStyleDraft(
      product?.product_style_assets?.find((asset) => asset.model_type === "male")
    )
  );

  const [femaleStyle, setFemaleStyle] = useState<DraftStyleAsset>(() =>
    makeStyleDraft(
      product?.product_style_assets?.find((asset) => asset.model_type === "female")
    )
  );

  const [selectedCollections, setSelectedCollections] = useState(memberships);
  const [saving, setSaving] = useState(false);

  function moveImage(index: number, direction: number) {
    const next = [...images];
    const target = index + direction;
    const source = next[index];
    const destination = next[target];

    if (!source || !destination) return;

    next[index] = destination;
    next[target] = source;
    setImages(next);
  }

  function updateStyle(
    model: "male" | "female",
    changes: Partial<DraftStyleAsset>
  ) {
    if (model === "male") {
      setMaleStyle((current) => ({ ...current, ...changes }));
    } else {
      setFemaleStyle((current) => ({ ...current, ...changes }));
    }
  }

  async function saveStyleAsset(
    productId: string,
    model: "male" | "female",
    asset: DraftStyleAsset
  ) {
    if (!asset.image_url.trim()) {
      const result = await supabase
        .from("product_style_assets")
        .delete()
        .eq("product_id", productId)
        .eq("model_type", model);

      if (result.error) throw result.error;
      return;
    }

    const result = await supabase
      .from("product_style_assets")
      .upsert(
        {
          product_id: productId,
          model_type: model,
          image_url: asset.image_url,
          category: asset.category,
          enabled: asset.enabled,
          default_x: asset.default_x,
          default_y: asset.default_y,
          default_width: asset.default_width,
          default_height: asset.default_height,
          default_rotation: asset.default_rotation,
        },
        { onConflict: "product_id,model_type" }
      );

    if (result.error) throw result.error;
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();

    if (!name.trim() || !variants.length) {
      toast.error("Enter a product name and at least one variation");
      return;
    }

    if (
      new Set(
        variants.map((v) => `${v.size.trim()}|${v.color.trim()}`)
      ).size !== variants.length
    ) {
      toast.error("Each size and color combination must be unique");
      return;
    }

    if (start && end && new Date(start) >= new Date(end)) {
      toast.error("The end date must follow the start date");
      return;
    }

    const primary = images.findIndex((image) => image.is_primary);
    setSaving(true);

    try {
      const id = product?.id ?? crypto.randomUUID();

      const payload = {
        id,
        name: name.trim(),
        slug: slugify(slug || name),
        description,
        price: Number(price),
        sale_price: salePrice === "" ? null : Number(salePrice),
        published,
        featured,
        sold_out: soldOut,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        available_from: start ? new Date(start).toISOString() : null,
        available_until: end ? new Date(end).toISOString() : null,
      };

      const result = await supabase.from("products").upsert(payload);
      if (result.error) throw result.error;

      const variantsResult = await supabase
        .from("product_variants")
        .upsert(
          variants.map((v) => ({
            ...v,
            size: v.size.trim(),
            color: v.color.trim(),
            product_id: id,
          }))
        );

      if (variantsResult.error) throw variantsResult.error;

      const removedVariants =
        product?.product_variants
          .filter((v) => !variants.some((next) => next.id === v.id))
          .map((v) => v.id) ?? [];

      if (removedVariants.length) {
        const result = await supabase
          .from("product_variants")
          .delete()
          .in("id", removedVariants);

        if (result.error) throw result.error;
      }

      if (images.length) {
        const result = await supabase
          .from("product_images")
          .upsert(
            images.map((image, index) => ({
              ...image,
              product_id: id,
              position: index,
              is_primary: index === (primary < 0 ? 0 : primary),
            }))
          );

        if (result.error) throw result.error;
      }

      const removedImages =
        product?.product_images
          .filter((image) => !images.some((next) => next.id === image.id))
          .map((image) => image.id) ?? [];

      if (removedImages.length) {
        const result = await supabase
          .from("product_images")
          .delete()
          .in("id", removedImages);

        if (result.error) throw result.error;
      }

      await saveStyleAsset(id, "male", maleStyle);
      await saveStyleAsset(id, "female", femaleStyle);

      const clear = await supabase
        .from("product_collections")
        .delete()
        .eq("product_id", id);

      if (clear.error) throw clear.error;

      if (selectedCollections.length) {
        const result = await supabase
          .from("product_collections")
          .insert(
            selectedCollections.map((collection_id) => ({
              product_id: id,
              collection_id,
            }))
          );

        if (result.error) throw result.error;
      }

      toast.success("Product saved");
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save the product"
      );
    } finally {
      setSaving(false);
    }
  }

  function StyleAssetEditor({
    model,
    asset,
  }: {
    model: "male" | "female";
    asset: DraftStyleAsset;
  }) {
    return (
      <div className="space-y-4 rounded-md border p-4">
        <div>
          <h4 className="font-medium capitalize">{model} model image</h4>
          <p className="text-xs text-muted-foreground">
            Upload a separate transparent garment image for this model. Do not
            use the regular storefront product photo here.
          </p>
        </div>

        {asset.image_url ? (
          <div className="flex items-center gap-3">
            <img
              src={asset.image_url}
              alt={`${model} Style garment`}
              className="h-24 w-24 rounded border object-contain"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updateStyle(model, { image_url: "" })}
            >
              Remove Style image
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No Style image uploaded yet.
          </p>
        )}

        <MediaPicker
          label={`Upload ${model} Style image`}
          onSelect={(url) => updateStyle(model, { image_url: url })}
        />

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={asset.enabled}
            onChange={(event) =>
              updateStyle(model, { enabled: event.target.checked })
            }
          />
          Show this garment in the Style builder
        </label>

        <Field label="Garment category">
          <select
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            value={asset.category}
            onChange={(event) =>
              updateStyle(model, {
                category: event.target.value as StyleCategory,
              })
            }
          >
            <option value="tops">Tops</option>
            <option value="bottoms">Bottoms</option>
            <option value="shoes">Shoes</option>
            <option value="accessories">Accessories</option>
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Default X position (%)">
            <Input
              type="number"
              value={asset.default_x}
              onChange={(event) =>
                updateStyle(model, { default_x: Number(event.target.value) })
              }
            />
          </Field>

          <Field label="Default Y position (%)">
            <Input
              type="number"
              value={asset.default_y}
              onChange={(event) =>
                updateStyle(model, { default_y: Number(event.target.value) })
              }
            />
          </Field>

          <Field label="Default width (%)">
            <Input
              type="number"
              min="1"
              value={asset.default_width}
              onChange={(event) =>
                updateStyle(model, {
                  default_width: Number(event.target.value),
                })
              }
            />
          </Field>

          <Field label="Default height (%)">
            <Input
              type="number"
              min="1"
              value={asset.default_height}
              onChange={(event) =>
                updateStyle(model, {
                  default_height: Number(event.target.value),
                })
              }
            />
          </Field>

          <Field label="Default rotation (degrees)">
            <Input
              type="number"
              value={asset.default_rotation}
              onChange={(event) =>
                updateStyle(model, {
                  default_rotation: Number(event.target.value),
                })
              }
            />
          </Field>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <Input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>

        <Field label="URL name">
          <Input
            value={slug}
            placeholder={slugify(name)}
            onChange={(event) => setSlug(event.target.value)}
          />
        </Field>
      </div>

      <Field label="Description">
        <Textarea
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price (USD)">
          <Input
            required
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          />
        </Field>

        <Field label="Sale price (optional)">
          <Input
            type="number"
            min="0"
            step="0.01"
            value={salePrice}
            onChange={(event) => setSalePrice(event.target.value)}
          />
        </Field>
      </div>

      <div className="flex flex-wrap gap-5 text-sm">
        {[
          ["Published", published, setPublished],
          ["Featured", featured, setFeatured],
          ["Sold out", soldOut, setSoldOut],
        ].map(([label, value, setter]) => (
          <label
            key={String(label)}
            className="flex items-center gap-2"
          >
            <input
              type="checkbox"
              checked={Boolean(value)}
              onChange={(event) =>
                (setter as (value: boolean) => void)(event.target.checked)
              }
            />
            {String(label)}
          </label>
        ))}
      </div>

      <Field label="Tags (comma separated)">
        <Input
          value={tags}
          onChange={(event) => setTags(event.target.value)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Available from">
          <Input
            type="datetime-local"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </Field>

        <Field label="Available until">
          <Input
            type="datetime-local"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
        </Field>
      </div>

      <section className="border-t pt-5">
        <h3 className="mb-1">Variations & inventory</h3>
        <p className="mb-3 text-xs text-muted-foreground">
          Select a size for each inventory variation. Set stock to zero to
          disable that size; unavailable sizes are hidden from customers.
        </p>

        <div className="space-y-4">
          {variants.map((variant, index) => (
            <div key={variant.id} className="space-y-3 border p-3">
              <div>
                <p className="mb-2 text-xs">
                  Size · variation {index + 1}
                </p>

                <div className="flex flex-wrap gap-2">
                  {[...APPAREL_SIZES, ""].map((size) => (
                    <Button
                      key={size || "one-size"}
                      type="button"
                      size="sm"
                      variant={variant.size === size ? "default" : "outline"}
                      aria-pressed={variant.size === size}
                      onClick={() =>
                        setVariants((current) =>
                          current.map((v) =>
                            v.id === variant.id ? { ...v, size } : v
                          )
                        )
                      }
                    >
                      {size || "One size"}
                    </Button>
                  ))}

                  {variant.size &&
                    !(APPAREL_SIZES as readonly string[]).includes(
                      variant.size
                    ) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        aria-pressed="true"
                      >
                        {variant.size} · existing
                      </Button>
                    )}
                </div>
              </div>

              <div className="grid grid-cols-[1fr_100px_36px] gap-2">
                <Input
                  aria-label={`Variation ${index + 1} color`}
                  placeholder="Color (optional)"
                  value={variant.color}
                  onChange={(event) =>
                    setVariants((current) =>
                      current.map((v) =>
                        v.id === variant.id
                          ? { ...v, color: event.target.value }
                          : v
                      )
                    )
                  }
                />

                <Input
                  aria-label={`Variation ${index + 1} stock`}
                  type="number"
                  min="0"
                  step="1"
                  value={variant.stock}
                  onChange={(event) =>
                    setVariants((current) =>
                      current.map((v) =>
                        v.id === variant.id
                          ? {
                              ...v,
                              stock: Math.max(0, Number(event.target.value)),
                            }
                          : v
                      )
                    )
                  }
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove variation"
                  onClick={() =>
                    setVariants((current) =>
                      current.filter((v) => v.id !== variant.id)
                    )
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <Button
          className="mt-3"
          type="button"
          variant="outline"
          onClick={() =>
            setVariants((current) => [
              ...current,
              { id: crypto.randomUUID(), size: "", color: "", stock: 0 },
            ])
          }
        >
          <Plus />
          Add variation
        </Button>
      </section>

      <section className="border-t pt-5">
        <h3 className="mb-3">Images & mockups</h3>
        <p className="mb-3 text-xs text-muted-foreground">
          These are the regular storefront product photos. Style images are
          uploaded separately below.
        </p>

        {(() => {
          const preview =
            images.find((image) => image.is_primary) ?? images[0];

          return (
            <div className="mb-4 max-w-sm">
              <div className="aspect-square overflow-hidden bg-white">
                {preview ? (
                  <img
                    src={preview.url}
                    alt={`${name || "Product"} storefront preview`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <p className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Select an image to preview
                  </p>
                )}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Storefront mockup preview
              </p>
            </div>
          );
        })()}

        <div className="space-y-3">
          {images.map((image, index) => (
            <div
              key={image.id}
              className="flex flex-wrap items-center gap-2 border p-2"
            >
              <img
                src={image.url}
                alt={image.label}
                className="h-16 w-16 object-cover"
              />

              <Input
                className="min-w-24 flex-1"
                value={image.label}
                aria-label="Image view label"
                onChange={(event) =>
                  setImages((current) =>
                    current.map((i) =>
                      i.id === image.id
                        ? { ...i, label: event.target.value }
                        : i
                    )
                  )
                }
              />

              <label className="flex items-center gap-1 text-xs">
                <input
                  type="radio"
                  name="primary"
                  checked={image.is_primary}
                  onChange={() =>
                    setImages((current) =>
                      current.map((i) => ({
                        ...i,
                        is_primary: i.id === image.id,
                      }))
                    )
                  }
                />
                Primary
              </label>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Move image up"
                disabled={index === 0}
                onClick={() => moveImage(index, -1)}
              >
                <ArrowUp />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Move image down"
                disabled={index === images.length - 1}
                onClick={() => moveImage(index, 1)}
              >
                <ArrowDown />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove image"
                onClick={() =>
                  setImages((current) =>
                    current.filter((i) => i.id !== image.id)
                  )
                }
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>

        <div className="mt-3">
          <MediaPicker
            label="Add or replace image"
            onSelect={(url) =>
              setImages((current) => [
                ...current,
                {
                  id: crypto.randomUUID(),
                  url,
                  label: "front",
                  is_primary: current.length === 0,
                  position: current.length,
                },
              ])
            }
          />
        </div>
      </section>

      <section className="space-y-4 border-t pt-5">
        <div>
          <h3 className="mb-1">ANOMIE Style Assets</h3>
          <p className="text-xs text-muted-foreground">
            Upload separate garment images for the outfit builder. These
            images are independent of your storefront mockups. Use transparent
            PNG garment images where possible.
          </p>
        </div>

        <StyleAssetEditor model="male" asset={maleStyle} />
        <StyleAssetEditor model="female" asset={femaleStyle} />
      </section>

      <section className="border-t pt-5">
        <h3 className="mb-3">Collections</h3>

        <div className="flex flex-wrap gap-4 text-sm">
          {collections.map((collection) => (
            <label
              key={collection.id}
              className="flex items-center gap-2"
            >
              <input
                type="checkbox"
                checked={selectedCollections.includes(collection.id)}
                onChange={(event) =>
                  setSelectedCollections((current) =>
                    event.target.checked
                      ? [...current, collection.id]
                      : current.filter((id) => id !== collection.id)
                  )
                }
              />
              {collection.name}
            </label>
          ))}
        </div>
      </section>

      {product?.id && (
        <ProductCategoryAssignment productId={product.id} />
      )}

      <Button type="submit" className="w-full" disabled={saving}>
        {saving
          ? "Saving…"
          : published
            ? "Save & publish product"
            : "Save product draft"}
      </Button>
    </form>
  );
}
