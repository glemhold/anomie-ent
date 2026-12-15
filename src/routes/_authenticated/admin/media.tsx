
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2, Shirt, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/admin/field";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import {
  mediaKind,
  uploadMedia,
  useSettings,
  type Tables,
  type ProductStyleAsset,
} from "@/lib/store";
import { saveAndVerifySettings } from "@/lib/store-settings";

type Model = "male" | "female";
type Category = "tops" | "bottoms" | "shoes" | "accessories";

type StyleProduct = {
  id: string;
  name: string;
  published: boolean;
  product_style_assets: ProductStyleAsset[];
};

const DEFAULT_STYLE_SETTINGS = {
  style_page_enabled: "true",
  style_male_model_image: "/images/IMG_5319.jpeg",
  style_female_model_image: "/images/IMG_5320.jpeg",
  style_background_color: "#e9e5df",
  style_accent_color: "#171717",
  style_heading: "Your style. Your rules.",
  style_intro:
    "Build your own look using ANOMIE models and the official ANOMIE collection.",
  style_library_heading: "ANOMIE APPROVED COLLECTION",
  style_library_copy:
    "All clothing and accessories are curated by ANOMIE. New pieces are added through the official Style Manager.",
};

type StyleSettings = typeof DEFAULT_STYLE_SETTINGS;

export const Route = createFileRoute("/_authenticated/admin/media")({
  head: () =>
    pageHead(
      "Media Library — ANOMIE Admin",
      "Manage brand media and approved Style Manager assets.",
    ),
  component: Media,
});

function StyleAppearanceSettings() {
  const client = useQueryClient();

  const {
    data: settings,
    isLoading,
    error,
  } = useSettings();

  const [draft, setDraft] = useState<StyleSettings>(
    DEFAULT_STYLE_SETTINGS,
  );

  const [uploading, setUploading] = useState<Model | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;

    setDraft({
      style_page_enabled:
        settings.style_page_enabled === "false" ? "false" : "true",

      style_male_model_image:
        settings.style_male_model_image ||
        DEFAULT_STYLE_SETTINGS.style_male_model_image,

      style_female_model_image:
        settings.style_female_model_image ||
        DEFAULT_STYLE_SETTINGS.style_female_model_image,

      style_background_color:
        settings.style_background_color ||
        DEFAULT_STYLE_SETTINGS.style_background_color,

      style_accent_color:
        settings.style_accent_color ||
        DEFAULT_STYLE_SETTINGS.style_accent_color,

      style_heading:
        settings.style_heading ||
        DEFAULT_STYLE_SETTINGS.style_heading,

      style_intro:
        settings.style_intro ||
        DEFAULT_STYLE_SETTINGS.style_intro,

      style_library_heading:
        settings.style_library_heading ||
        DEFAULT_STYLE_SETTINGS.style_library_heading,

      style_library_copy:
        settings.style_library_copy ||
        DEFAULT_STYLE_SETTINGS.style_library_copy,
    });
  }, [settings]);

  function update(key: keyof StyleSettings, value: string) {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function uploadModel(model: Model, file?: File) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }

    setUploading(model);

    try {
      const uploaded = await uploadMedia(
        file,
        `style-models/${model}`,
      );

      update(
        model === "male"
          ? "style_male_model_image"
          : "style_female_model_image",
        uploaded.url,
      );

      toast.success(
        "Model photo uploaded. Save your Style appearance to publish it.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not upload model photo.",
      );
    } finally {
      setUploading(null);
    }
  }

  async function saveAppearance() {
    if (!settings) {
      toast.error("Settings have not loaded yet.");
      return;
    }

    setSaving(true);

    try {
      const nextSettings = {
        ...settings,
        ...draft,
      };

      const persisted = await saveAndVerifySettings(
        nextSettings,
        async (rows) => {
          const result = await supabase
            .from("site_settings")
            .upsert(
              rows.map(({ key, value }) => ({
                key,
                value,
                updated_at: new Date().toISOString(),
              })),
            );

          if (result.error) throw result.error;
        },
        async () => {
          const result = await supabase
            .from("site_settings")
            .select("key,value");

          if (result.error) throw result.error;

          return result.data ?? [];
        },
      );

      client.setQueryData(["settings"], persisted);

      toast.success("Style appearance saved and published.");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not save Style appearance.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">
        Loading Style settings…
      </p>
    );
  }

  if (error) {
    return (
      <p className="text-sm text-destructive">
        Could not load Style settings: {error.message}
      </p>
    );
  }

  return (
    <section className="space-y-6 border p-4 sm:p-6">
      <div>
        <h2 className="text-xl font-medium">
          Style Appearance
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage the model photos, colors, headings, and clothing-library
          presentation customers see on the Style page.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border p-4">
        <div>
          <h3 className="font-medium">Style Page Visibility</h3>
          <p className="text-sm text-muted-foreground">
            {draft.style_page_enabled === "true"
              ? "Style is currently visible to customers."
              : "Style is currently hidden from customers."}
          </p>
        </div>

        <Button
          type="button"
          variant={
            draft.style_page_enabled === "true"
              ? "default"
              : "outline"
          }
          onClick={() =>
            update(
              "style_page_enabled",
              draft.style_page_enabled === "true" ? "false" : "true",
            )
          }
        >
          {draft.style_page_enabled === "true"
            ? "Turn Style OFF"
            : "Turn Style ON"}
        </Button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {(["male", "female"] as const).map((model) => {
          const key =
            model === "male"
              ? "style_male_model_image"
              : "style_female_model_image";

          return (
            <div key={model} className="space-y-3">
              <h3 className="font-medium capitalize">
                {model} model
              </h3>

              <div className="flex aspect-[3/4] max-h-80 items-center justify-center overflow-hidden border bg-muted">
                <img
                  src={draft[key]}
                  alt={`${model} ANOMIE model`}
                  className="h-full w-full object-cover"
                />
              </div>

              <Field
                label={
                  uploading === model
                    ? "Uploading model photo…"
                    : `Upload ${model} model photo`
                }
              >
                <Input
                  type="file"
                  accept="image/*"
                  disabled={uploading !== null}
                  onChange={(event) => {
                    void uploadModel(
                      model,
                      event.target.files?.[0],
                    );
                    event.currentTarget.value = "";
                  }}
                />
              </Field>

              <Field label="Model image URL">
                <Input
                  value={draft[key]}
                  onChange={(event) =>
                    update(key, event.target.value)
                  }
                />
              </Field>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Model background color">
          <div className="flex gap-2">
            <Input
              type="color"
              value={draft.style_background_color}
              onChange={(event) =>
                update(
                  "style_background_color",
                  event.target.value,
                )
              }
              className="w-16"
            />
            <Input
              value={draft.style_background_color}
              onChange={(event) =>
                update(
                  "style_background_color",
                  event.target.value,
                )
              }
            />
          </div>
        </Field>

        <Field label="Hero / accent color">
          <div className="flex gap-2">
            <Input
              type="color"
              value={draft.style_accent_color}
              onChange={(event) =>
                update(
                  "style_accent_color",
                  event.target.value,
                )
              }
              className="w-16"
            />
            <Input
              value={draft.style_accent_color}
              onChange={(event) =>
                update(
                  "style_accent_color",
                  event.target.value,
                )
              }
            />
          </div>
        </Field>
      </div>

      <div className="space-y-4">
        <h3 className="font-medium">Main Style page</h3>

        <Field label="Main heading">
          <Input
            value={draft.style_heading}
            onChange={(event) =>
              update("style_heading", event.target.value)
            }
          />
        </Field>

        <Field label="Intro description">
          <Input
            value={draft.style_intro}
            onChange={(event) =>
              update("style_intro", event.target.value)
            }
          />
        </Field>
      </div>

      <div className="space-y-4">
        <h3 className="font-medium">Clothing library</h3>

        <Field label="Library heading">
          <Input
            value={draft.style_library_heading}
            onChange={(event) =>
              update(
                "style_library_heading",
                event.target.value,
              )
            }
          />
        </Field>

        <Field label="Library description">
          <Input
            value={draft.style_library_copy}
            onChange={(event) =>
              update(
                "style_library_copy",
                event.target.value,
              )
            }
          />
        </Field>
      </div>

      <Button
        onClick={() => void saveAppearance()}
        disabled={saving || uploading !== null}
      >
        {saving ? "Saving…" : "Save Style appearance"}
      </Button>
    </section>
  );
}

function StyleAssetEditor({
  product,
  model,
  asset,
  onSaved,
}: {
  product: StyleProduct;
  model: Model;
  asset?: ProductStyleAsset;
  onSaved: () => void;
}) {
  const { data: settings } = useSettings();

  const [imageUrl, setImageUrl] = useState(asset?.image_url ?? "");
  const [category, setCategory] = useState<Category>(
    (asset?.category as Category) ?? "tops",
  );
  const [enabled, setEnabled] = useState(asset?.enabled ?? true);
  const [x, setX] = useState(Number(asset?.default_x ?? 50));
  const [y, setY] = useState(Number(asset?.default_y ?? 50));
  const [width, setWidth] = useState(Number(asset?.default_width ?? 46));
  const [height, setHeight] = useState(Number(asset?.default_height ?? 34));
  const [rotation, setRotation] = useState(
    Number(asset?.default_rotation ?? 0),
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const modelImage =
    model === "male"
      ? settings?.style_male_model_image ||
        DEFAULT_STYLE_SETTINGS.style_male_model_image
      : settings?.style_female_model_image ||
        DEFAULT_STYLE_SETTINGS.style_female_model_image;

  async function uploadImage(file?: File) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }

    setUploading(true);

    try {
      const uploaded = await uploadMedia(
        file,
        `style-assets/${model}`,
      );

      setImageUrl(uploaded.url);
      toast.success("Style image uploaded.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!imageUrl.trim()) {
      toast.error("Upload or select a garment image first.");
      return;
    }

    setSaving(true);

    try {
      const result = await supabase
        .from("product_style_assets")
        .upsert(
          {
            product_id: product.id,
            model_type: model,
            image_url: imageUrl.trim(),
            category,
            enabled,
            default_x: x,
            default_y: y,
            default_width: width,
            default_height: height,
            default_rotation: rotation,
          },
          {
            onConflict: "product_id,model_type",
          },
        );

      if (result.error) throw result.error;

      toast.success(`${model} Style asset saved.`);
      onSaved();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not save Style asset.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!asset) return;

    if (
      !confirm(
        `Remove the ${model} Style asset for ${product.name}?`,
      )
    ) {
      return;
    }

    const result = await supabase
      .from("product_style_assets")
      .delete()
      .eq("product_id", product.id)
      .eq("model_type", model);

    if (result.error) {
      toast.error(result.error.message);
      return;
    }

    toast.success("Style asset removed.");
    onSaved();
  }

  return (
    <div className="space-y-4 rounded-md border p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-medium capitalize">
            {model} model
          </h3>
          <p className="text-xs text-muted-foreground">
            Preview and position this garment on the selected model.
          </p>
        </div>

        <span className="text-xs text-muted-foreground">
          {asset ? "Configured" : "Not configured"}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium">
            Live model preview
          </h4>
          <span className="text-xs text-muted-foreground">
            {model === "male" ? "Male model" : "Female model"}
          </span>
        </div>

        <div
          className="relative mx-auto w-full max-w-[320px] overflow-hidden rounded-md border"
          style={{
            aspectRatio: "3 / 4",
            backgroundColor:
              settings?.style_background_color ||
              DEFAULT_STYLE_SETTINGS.style_background_color,
          }}
        >
          <img
            src={modelImage}
            alt={`${model} model preview`}
            className="absolute inset-0 h-full w-full object-cover"
          />

          {imageUrl.trim() ? (
            <img
              src={imageUrl}
              alt={`${product.name} garment preview`}
              className="pointer-events-none absolute object-contain"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                width: `${width}%`,
                height: `${height}%`,
                transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
              }}
            />
          ) : (
            <div className="absolute inset-x-3 bottom-3 rounded-md bg-background/90 p-3 text-center text-xs text-muted-foreground">
              Upload a garment image to preview it on the model.
            </div>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Preview updates as you change position, size, or rotation.
          Transparent PNG images work best.
        </p>
      </div>

      {imageUrl ? (
        <div className="flex items-center gap-3">
          <div className="flex h-28 w-24 items-center justify-center border bg-muted p-2">
            <img
              src={imageUrl}
              alt={`${product.name} ${model} garment`}
              className="h-full w-full object-contain"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setImageUrl("")}
          >
            Clear image
          </Button>
        </div>
      ) : (
        <div className="flex h-24 items-center justify-center border border-dashed text-xs text-muted-foreground">
          No garment image selected
        </div>
      )}

      <Field
        label={
          uploading
            ? "Uploading…"
            : "Upload transparent garment image"
        }
      >
        <Input
          type="file"
          accept="image/*"
          disabled={uploading}
          onChange={(event) => {
            void uploadImage(event.target.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
      </Field>

      <Field label="Image URL">
        <Input
          value={imageUrl}
          onChange={(event) => setImageUrl(event.target.value)}
          placeholder="Paste an existing image URL"
        />
      </Field>

      <Field label="Category">
        <select
          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as Category)
          }
        >
          <option value="tops">Tops</option>
          <option value="bottoms">Bottoms</option>
          <option value="shoes">Shoes</option>
          <option value="accessories">Accessories</option>
        </select>
      </Field>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) =>
            setEnabled(event.target.checked)
          }
        />
        Publish this asset in the Style builder
      </label>

      <div className="grid grid-cols-2 gap-3">
        <Field label="X position (%)">
          <Input
            type="number"
            value={x}
            onChange={(event) => setX(Number(event.target.value))}
          />
        </Field>

        <Field label="Y position (%)">
          <Input
            type="number"
            value={y}
            onChange={(event) => setY(Number(event.target.value))}
          />
        </Field>

        <Field label="Width (%)">
          <Input
            type="number"
            min="1"
            value={width}
            onChange={(event) =>
              setWidth(Number(event.target.value))
            }
          />
        </Field>

        <Field label="Height (%)">
          <Input
            type="number"
            min="1"
            value={height}
            onChange={(event) =>
              setHeight(Number(event.target.value))
            }
          />
        </Field>

        <Field label="Rotation (degrees)">
          <Input
            type="number"
            value={rotation}
            onChange={(event) =>
              setRotation(Number(event.target.value))
            }
          />
        </Field>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => void save()}
          disabled={saving || uploading}
        >
          {saving ? "Saving…" : "Save Style asset"}
        </Button>

        {asset ? (
          <Button
            variant="outline"
            onClick={() => void remove()}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function Media() {
  const client = useQueryClient();

  const [tab, setTab] = useState<"library" | "style">("style");
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("general");
  const [uploading, setUploading] = useState(false);

  const [selected, setSelected] =
    useState<Tables<"media_assets"> | null>(null);

  const [name, setName] = useState("");
  const [editFolder, setEditFolder] = useState("");

  const { data = [] } = useQuery({
    queryKey: ["admin-media"],
    queryFn: async () => {
      const result = await supabase
        .from("media_assets")
        .select("*")
        .order("created_at", { ascending: false });

      if (result.error) throw result.error;

      return result.data;
    },
  });

  const {
    data: products = [],
    isLoading: loadingProducts,
    error: productsError,
  } = useQuery({
    queryKey: ["admin-style-products"],
    queryFn: async () => {
      const result = await supabase
        .from("products")
        .select("id,name,published,product_style_assets(*)")
        .order("name");

      if (result.error) throw result.error;

      return (result.data ?? []) as StyleProduct[];
    },
  });

  async function refreshStyle() {
    await client.invalidateQueries({
      queryKey: ["admin-style-products"],
    });

    await client.invalidateQueries({
      queryKey: ["public-products"],
    });
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;

    setUploading(true);

    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) {
          throw new Error("Choose an image file.");
        }

        await uploadMedia(
          file,
          folder.trim() || "general",
        );
      }

      toast.success("Images uploaded.");

      await client.invalidateQueries({
        queryKey: ["admin-media"],
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function rename() {
    if (!selected || !name.trim()) return;

    const result = await supabase
      .from("media_assets")
      .update({
        name: name.trim(),
        folder: editFolder.trim() || "general",
      })
      .eq("id", selected.id);

    if (result.error) {
      toast.error(result.error.message);
    } else {
      setSelected(null);
      toast.success("Media updated.");

      await client.invalidateQueries({
        queryKey: ["admin-media"],
      });
    }
  }

  async function remove(asset: Tables<"media_assets">) {
    if (!confirm(`Delete ${asset.name}? This cannot be undone.`)) {
      return;
    }

    try {
      const [
        images,
        collections,
        settings,
        styleAssets,
      ] = await Promise.all([
        supabase
          .from("product_images")
          .select("id")
          .eq("url", asset.url),

        supabase
          .from("collections")
          .select("id,cover_url,banner_url"),

        supabase
          .from("site_settings")
          .select("value"),

        supabase
          .from("product_style_assets")
          .select("id")
          .eq("image_url", asset.url),
      ]);

      if (images.error) throw images.error;
      if (collections.error) throw collections.error;
      if (settings.error) throw settings.error;
      if (styleAssets.error) throw styleAssets.error;

      if (
        images.data.length ||
        styleAssets.data.length ||
        collections.data.some(
          (collection) =>
            collection.cover_url === asset.url ||
            collection.banner_url === asset.url,
        ) ||
        settings.data.some(
          (setting) => setting.value === asset.url,
        )
      ) {
        toast.error(
          "This image is in use. Remove it from its page or product first.",
        );
        return;
      }

      const storage = await supabase.storage
        .from("media")
        .remove([asset.path]);

      if (storage.error) throw storage.error;

      const result = await supabase
        .from("media_assets")
        .delete()
        .eq("id", asset.id);

      if (result.error) throw result.error;

      toast.success("Media deleted.");

      await client.invalidateQueries({
        queryKey: ["admin-media"],
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not delete media.",
      );
    }
  }

  const filtered = data.filter((asset) =>
    `${asset.name} ${asset.folder}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
          ANOMIE owner panel
        </p>

        <h1 className="mt-2 text-3xl font-light">
          Media Library
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage brand media, approved Style assets, and the customer-facing
          Style page appearance.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b pb-4">
        <Button
          variant={tab === "style" ? "default" : "outline"}
          onClick={() => setTab("style")}
        >
          <Shirt className="mr-2 h-4 w-4" />
          Style Manager
        </Button>

        <Button
          variant={tab === "library" ? "default" : "outline"}
          onClick={() => setTab("library")}
        >
          <ImageIcon className="mr-2 h-4 w-4" />
          General Media
        </Button>
      </div>

      {tab === "style" ? (
        <section className="space-y-6">
          <StyleAppearanceSettings />

          <div>
            <h2 className="text-xl font-medium">
              Approved Style assets
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Add separate garment images for each model. Set their default
              position, size, category, and visibility. Only enabled assets
              appear in the customer-facing Style builder.
            </p>
          </div>

          {loadingProducts ? (
            <p className="py-8 text-sm text-muted-foreground">
              Loading products…
            </p>
          ) : productsError ? (
            <p className="py-8 text-sm text-destructive">
              Products could not be loaded. Check the database permissions.
            </p>
          ) : products.length ? (
            <div className="space-y-6">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="space-y-4 border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg">
                        {product.name}
                      </h3>

                      <p className="text-xs text-muted-foreground">
                        {product.published
                          ? "Published product"
                          : "Unpublished product"}
                      </p>
                    </div>

                    <span className="text-xs text-muted-foreground">
                      {product.product_style_assets?.filter(
                        (asset) => asset.enabled,
                      ).length ?? 0}
                      {" "}enabled Style assets
                    </span>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    {(["male", "female"] as const).map((model) => (
                      <StyleAssetEditor
                        key={`${product.id}-${model}`}
                        product={product}
                        model={model}
                        asset={product.product_style_assets?.find(
                          (item) => item.model_type === model,
                        )}
                        onSaved={() => void refreshStyle()}
                      />
                    ))}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="py-8 text-sm text-muted-foreground">
              No products found. Create a product before adding Style assets.
            </p>
          )}
        </section>
      ) : (
        <section>
          <div className="my-5 grid gap-4 border-y py-5 sm:grid-cols-3">
            <Field label="Search media">
              <Input
                placeholder="Name or folder"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </Field>

            <Field label="Upload folder">
              <Input
                value={folder}
                onChange={(event) => setFolder(event.target.value)}
              />
            </Field>

            <Field label={uploading ? "Uploading…" : "Upload images"}>
              <Input
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                onChange={(event) => {
                  void upload(event.target.files);
                  event.currentTarget.value = "";
                }}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {filtered.map((asset) => {
              const kind = mediaKind(asset.path, asset.folder);

              return (
                <div
                  key={asset.id}
                  className="min-w-0 border bg-background"
                >
                  <div className="flex aspect-square items-center justify-center overflow-hidden bg-muted">
                    {kind === "image" ? (
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="h-full w-full object-cover"
                      />
                    ) : kind === "video" ? (
                      <video
                        src={asset.url}
                        controls
                        preload="metadata"
                        className="max-h-full max-w-full"
                        aria-label={`Preview ${asset.name}`}
                      />
                    ) : kind === "audio" ? (
                      <audio
                        src={asset.url}
                        controls
                        preload="none"
                        className="w-full px-2"
                        aria-label={`Preview ${asset.name}`}
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Unsupported preview
                      </span>
                    )}
                  </div>

                  <div className="p-3">
                    <p
                      className="truncate text-xs"
                      title={asset.name}
                    >
                      {asset.name}
                    </p>

                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                      {asset.folder} · {kind}
                    </p>

                    <div className="mt-2 flex">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Rename ${asset.name}`}
                        onClick={() => {
                          setSelected(asset);
                          setName(asset.name);
                          setEditFolder(asset.folder);
                        }}
                      >
                        <Pencil />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${asset.name}`}
                        onClick={() => void remove(asset)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {!filtered.length ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No matching media.
            </p>
          ) : null}

          <Dialog
            open={Boolean(selected)}
            onOpenChange={(open) => {
              if (!open) setSelected(null);
            }}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit media</DialogTitle>
                <DialogDescription>
                  Rename or move this media file to another folder.
                </DialogDescription>
              </DialogHeader>

              <Field label="Name">
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>

              <Field label="Folder">
                <Input
                  value={editFolder}
                  onChange={(event) =>
                    setEditFolder(event.target.value)
                  }
                />
              </Field>

              <Button onClick={() => void rename()}>
                Save changes
              </Button>
            </DialogContent>
          </Dialog>
        </section>
      )}
    </div>
  );
}
