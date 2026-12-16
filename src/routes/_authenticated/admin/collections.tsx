
import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/admin/field";
import { MediaPicker } from "@/components/admin/media-picker";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { slugify, type Collection } from "@/lib/store";

export const Route = createFileRoute(
  "/_authenticated/admin/collections"
)({
  head: () =>
    pageHead(
      "Collections — ANOMIE Admin",
      "Manage collections, release details and product ordering."
    ),
  component: Collections,
});

function Collections() {
  const client = useQueryClient();
  const [editing, setEditing] = useState<Collection | null>(null);
  const [open, setOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-collections"],
    queryFn: async () => {
      const [collections, products, links] = await Promise.all([
        supabase.from("collections").select("*").order("position"),
        supabase.from("products").select("id,name").order("name"),
        supabase
          .from("product_collections")
          .select("*")
          .order("position"),
      ]);

      if (collections.error) throw collections.error;
      if (products.error) throw products.error;
      if (links.error) throw links.error;

      return {
        collections: collections.data,
        products: products.data,
        links: links.data,
      };
    },
  });

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["admin-collections"] }),
      client.invalidateQueries({ queryKey: ["public-collections"] }),
      client.invalidateQueries({ queryKey: ["collection"] }),
      client.invalidateQueries({ queryKey: ["collection-products"] }),
      client.invalidateQueries({ queryKey: ["homepage-collection-links"] }),
      client.invalidateQueries({ queryKey: ["shop-collection-links"] }),
    ]);
  }

  async function remove(collection: Collection) {
    if (
      !confirm(
        `Delete ${collection.name}? Products will not be deleted.`
      )
    ) return;

    const { error } = await supabase
      .from("collections")
      .delete()
      .eq("id", collection.id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Collection deleted");
      await refresh();
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl">Collections</h1>

        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus />
          New collection
        </Button>
      </div>

      {isLoading && (
        <p className="mt-6 text-sm">Loading collections...</p>
      )}

      {error && (
        <p className="mt-6 text-sm text-destructive">
          Could not load collections: {error.message}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.collections.map((collection) => (
          <div
            key={collection.id}
            className="border bg-background"
          >
            <div className="aspect-[4/3] bg-muted">
              {collection.cover_url ? (
                <img
                  src={collection.cover_url}
                  alt={collection.name}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>

            <div className="p-4">
              <h2>{collection.name}</h2>

              <p className="mt-1 text-xs text-muted-foreground">
                {collection.published ? "Published" : "Draft"} ·{" "}
                {
                  data.links.filter(
                    (link) => link.collection_id === collection.id
                  ).length
                }{" "}
                products
              </p>

              <div className="mt-3 space-y-1 text-xs">
                <p>
                  Homepage:{" "}
                  {collection.show_on_homepage ? "On" : "Off"}
                </p>
                <p>
                  Shop: {collection.show_in_shop ? "On" : "Off"}
                </p>
              </div>

              <div className="mt-3 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditing(collection);
                    setOpen(true);
                  }}
                >
                  <Pencil />
                  Edit
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${collection.name}`}
                  onClick={() => void remove(collection)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {data && !data.collections.length && (
        <p className="mt-8 text-sm text-muted-foreground">
          No collections yet.
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit collection" : "New collection"}
            </DialogTitle>
            <DialogDescription>
              Manage this release, its visibility and its products.
            </DialogDescription>
          </DialogHeader>

          {open && data && (
            <CollectionEditor
              key={editing?.id ?? "new"}
              collection={editing}
              products={data.products}
              productIds={data.links
                .filter(
                  (link) => link.collection_id === editing?.id
                )
                .map((link) => link.product_id)}
              onSaved={() => {
                setOpen(false);
                void refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CollectionEditor({
  collection,
  products,
  productIds,
  onSaved,
}: {
  collection: Collection | null;
  products: { id: string; name: string }[];
  productIds: string[];
  onSaved: () => void;
}) {
  const [name, setName] = useState(collection?.name ?? "");
  const [slug, setSlug] = useState(collection?.slug ?? "");
  const [description, setDescription] = useState(
    collection?.description ?? ""
  );
  const [release, setRelease] = useState(
    collection?.release_info ?? ""
  );
  const [cover, setCover] = useState(
    collection?.cover_url ?? ""
  );
  const [banner, setBanner] = useState(
    collection?.banner_url ?? ""
  );

  const [published, setPublished] = useState(
    collection?.published ?? false
  );
  const [showHomepage, setShowHomepage] = useState(
    collection?.show_on_homepage ?? false
  );
  const [showInShop, setShowInShop] = useState(
    collection?.show_in_shop ?? true
  );

  const [position, setPosition] = useState(
    collection?.position ?? 0
  );
  const [ids, setIds] = useState(productIds);
  const [saving, setSaving] = useState(false);

  function move(index: number, offset: number) {
    const next = [...ids];
    const a = next[index];
    const b = next[index + offset];

    if (!a || !b) return;

    next[index] = b;
    next[index + offset] = a;
    setIds(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      toast.error("Collection name is required.");
      return;
    }

    setSaving(true);

    try {
      const id = collection?.id ?? crypto.randomUUID();

      const { error: collectionError } = await supabase
        .from("collections")
        .upsert({
          id,
          name: name.trim(),
          slug: slugify(slug || name),
          description,
          release_info: release,
          cover_url: cover || null,
          banner_url: banner || null,
          published,
          show_on_homepage: showHomepage,
          show_in_shop: showInShop,
          position,
        });

      if (collectionError) throw collectionError;

      const { error: deleteError } = await supabase
        .from("product_collections")
        .delete()
        .eq("collection_id", id);

      if (deleteError) throw deleteError;

      if (ids.length > 0) {
        const { error: insertError } = await supabase
          .from("product_collections")
          .insert(
            ids.map((product_id, index) => ({
              product_id,
              collection_id: id,
              position: index,
            }))
          );

        if (insertError) throw insertError;
      }

      toast.success("Collection saved successfully.");
      onSaved();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save collection."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <Field label="Name">
        <Input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>

      <Field label="URL name">
        <Input
          placeholder={slugify(name)}
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
        />
      </Field>

      <Field label="Description">
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>

      <Field label="Release information">
        <Input
          value={release}
          onChange={(e) => setRelease(e.target.value)}
        />
      </Field>

      {/* COLLECTION VISIBILITY SETTINGS */}
      <section className="space-y-4 rounded-md border p-4">
        <div>
          <h3 className="font-semibold">Collection visibility</h3>
          <p className="text-sm text-muted-foreground">
            Choose where this collection appears on your store.
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 accent-black"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />
          <span>
            <span className="block font-medium">Published</span>
            <span className="text-sm text-muted-foreground">
              Allow visitors to open this collection's page.
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 accent-black"
            checked={showHomepage}
            onChange={(e) => setShowHomepage(e.target.checked)}
          />
          <span>
            <span className="block font-medium">Show on Homepage</span>
            <span className="text-sm text-muted-foreground">
              Display this collection on the homepage.
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 accent-black"
            checked={showInShop}
            onChange={(e) => setShowInShop(e.target.checked)}
          />
          <span>
            <span className="block font-medium">Show in Shop</span>
            <span className="text-sm text-muted-foreground">
              Display this collection in the Shop filters.
            </span>
          </span>
        </label>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Cover", cover, setCover],
          ["Banner", banner, setBanner],
        ].map(([label, value, setter]) => (
          <div key={String(label)}>
            <p className="mb-2 text-sm">
              {String(label)} image
            </p>

            {value ? (
              <img
                src={String(value)}
                alt=""
                className="mb-2 h-28 w-full object-contain"
              />
            ) : null}

            <MediaPicker
              onSelect={setter as (url: string) => void}
            />

            {value ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove ${label} image`}
                onClick={() =>
                  (setter as (url: string) => void)("")
                }
              >
                <Trash2 />
              </Button>
            ) : null}
          </div>
        ))}
      </div>

      <Field label="Collection order">
        <Input
          type="number"
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
        />
      </Field>

      <section className="border-t pt-4">
        <h3 className="mb-3 font-medium">Products</h3>

        <div className="max-h-40 space-y-2 overflow-y-auto">
          {products.map((product) => (
            <label
              key={product.id}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                checked={ids.includes(product.id)}
                onChange={(e) =>
                  setIds((current) =>
                    e.target.checked
                      ? [...current, product.id]
                      : current.filter((id) => id !== product.id)
                  )
                }
              />
              {product.name}
            </label>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          {ids.map((id, index) => (
            <div
              key={id}
              className="flex items-center justify-between border p-2 text-sm"
            >
              <span>
                {index + 1}.{" "}
                {products.find((p) => p.id === id)?.name}
              </span>

              <div className="flex">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={index === 0}
                  aria-label="Move product up"
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp />
                </Button>

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={index === ids.length - 1}
                  aria-label="Move product down"
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Button
        type="submit"
        disabled={saving}
        className="w-full"
      >
        {saving ? "Saving..." : "Save collection"}
      </Button>
    </form>
  );
}

