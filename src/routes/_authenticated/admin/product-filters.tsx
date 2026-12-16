
import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/admin/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { slugify } from "@/lib/store";

type FilterCategory = {
  id: string;
  name: string;
  slug: string;
  position: number;
  created_at?: string;
};

export const Route = createFileRoute(
  "/_authenticated/admin/product-filters"
)({
  head: () =>
    pageHead(
      "Product Filters — ANOMIE Admin",
      "Manage Shop product filter categories."
    ),
  component: ProductFilters,
});

function ProductFilters() {
  const client = useQueryClient();

  const [editing, setEditing] = useState<FilterCategory | null>(null);
  const [open, setOpen] = useState(false);

  const {
    data: categories = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin-product-filter-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_filter_categories" as any)
        .select("*")
        .order("position", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;

      return (data ?? []) as FilterCategory[];
    },
  });

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({
        queryKey: ["admin-product-filter-categories"],
      }),
      client.invalidateQueries({
        queryKey: ["public-product-filter-categories"],
      }),
      client.invalidateQueries({
        queryKey: ["admin-product-filter-assignments"],
      }),
      client.invalidateQueries({
        queryKey: ["public-product-filter-assignments"],
      }),
    ]);
  }

  function startNew() {
    setEditing(null);
    setOpen(true);
  }

  function startEditing(category: FilterCategory) {
    setEditing(category);
    setOpen(true);
  }

  async function remove(category: FilterCategory) {
    const confirmed = window.confirm(
      `Delete "${category.name}"? This removes the category from assigned products, but does not delete the products themselves.`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("product_filter_categories" as any)
      .delete()
      .eq("id", category.id);

    if (error) {
      toast.error(`Could not delete category: ${error.message}`);
      return;
    }

    toast.success("Category deleted.");
    await refresh();
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Product Filters</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and manage the categories customers can use to browse
            products in your Shop.
          </p>
        </div>

        <Button onClick={startNew}>
          <Plus className="mr-2 h-4 w-4" />
          Add category
        </Button>
      </div>

      <div className="mt-6 rounded-md border bg-background">
        {isLoading && (
          <p className="p-6 text-sm text-muted-foreground">
            Loading categories...
          </p>
        )}

        {error && (
          <p className="p-6 text-sm text-destructive">
            Could not load categories: {error.message}
          </p>
        )}

        {!isLoading && !error && categories.length === 0 && (
          <div className="p-10 text-center">
            <h2 className="font-medium">No categories yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Add your first category, such as T-Shirts, Hoodies, or
              Accessories.
            </p>
            <Button className="mt-4" onClick={startNew}>
              <Plus className="mr-2 h-4 w-4" />
              Create first category
            </Button>
          </div>
        )}

        {categories.map((category) => (
          <div
            key={category.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b p-4 last:border-b-0"
          >
            <div className="min-w-0">
              <h2 className="font-medium">{category.name}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                URL: /shop?category={category.slug}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Display order: {category.position}
              </p>
            </div>

            <div className="flex shrink-0 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => startEditing(category)}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Button>

              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${category.name}`}
                onClick={() => void remove(category)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit category" : "Create category"}
            </DialogTitle>
            <DialogDescription>
              Categories can later be assigned to products and displayed
              in the Shop filters and Shop navigation.
            </DialogDescription>
          </DialogHeader>

          {open && (
            <CategoryEditor
              key={editing?.id ?? "new-category"}
              category={editing}
              onCancel={() => setOpen(false)}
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

function CategoryEditor({
  category,
  onCancel,
  onSaved,
}: {
  category: FilterCategory | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [position, setPosition] = useState(category?.position ?? 0);
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanName = name.trim();

    if (!cleanName) {
      toast.error("Enter a category name.");
      return;
    }

    const cleanSlug = slugify(cleanName);

    if (!cleanSlug || cleanSlug === "item") {
      toast.error("Enter a valid category name.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: cleanName,
        slug: cleanSlug,
        position: Math.max(0, Math.floor(Number(position) || 0)),
      };

      const query = supabase
        .from("product_filter_categories" as any);

      const result = category
        ? await query
            .update(payload)
            .eq("id", category.id)
        : await query.insert(payload);

      if (result.error) throw result.error;

      toast.success(
        category ? "Category updated." : "Category created."
      );

      onSaved();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not save category.";

      if (message.toLowerCase().includes("duplicate")) {
        toast.error("A category with that name or URL already exists.");
      } else {
        toast.error(message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Category name">
        <Input
          autoFocus
          required
          maxLength={60}
          placeholder="Example: Hoodies"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>

      <Field label="Display order">
        <Input
          type="number"
          min={0}
          step={1}
          value={position}
          onChange={(event) =>
            setPosition(Number(event.target.value))
          }
        />
      </Field>

      <p className="text-xs text-muted-foreground">
        Lower display numbers appear first. The URL name is generated
        automatically from the category name.
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>
          {saving
            ? "Saving..."
            : category
              ? "Save changes"
              : "Create category"}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
