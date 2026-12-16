
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
  position: number;
};

export function ProductCategoryAssignment({
  productId,
}: {
  productId: string;
}) {
  const client = useQueryClient();
  const [saving, setSaving] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-product-category-assignment", productId],
    queryFn: async () => {
      const [categoriesResult, assignmentsResult] = await Promise.all([
        supabase
          .from("product_filter_categories" as any)
          .select("*")
          .order("position")
          .order("name"),
        supabase
          .from("product_filter_assignments" as any)
          .select("category_id")
          .eq("product_id", productId),
      ]);

      if (categoriesResult.error) throw categoriesResult.error;
      if (assignmentsResult.error) throw assignmentsResult.error;

      return {
        categories: (categoriesResult.data ?? []) as Category[],
        assignedIds: (assignmentsResult.data ?? []).map(
          (item: any) => item.category_id as string
        ),
      };
    },
  });

  const [selectedIds, setSelectedIds] = useState<string[] | null>(null);

  const selected = selectedIds ?? data?.assignedIds ?? [];

  async function save() {
    setSaving(true);

    try {
      const { error: deleteError } = await supabase
        .from("product_filter_assignments" as any)
        .delete()
        .eq("product_id", productId);

      if (deleteError) throw deleteError;

      if (selected.length > 0) {
        const { error: insertError } = await supabase
          .from("product_filter_assignments" as any)
          .insert(
            selected.map((category_id) => ({
              product_id: productId,
              category_id,
            }))
          );

        if (insertError) throw insertError;
      }

      toast.success("Product categories saved.");

      setSelectedIds(null);

      await Promise.all([
        client.invalidateQueries({
          queryKey: ["admin-product-category-assignment", productId],
        }),
        client.invalidateQueries({
          queryKey: ["admin-product-filter-assignments"],
        }),
        client.invalidateQueries({
          queryKey: ["public-product-filter-assignments"],
        }),
        client.invalidateQueries({
          queryKey: ["public-products"],
        }),
      ]);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save product categories."
      );
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading categories...</p>;
  }

  if (error) {
    return (
      <p className="text-sm text-destructive">
        Could not load categories: {error.message}
      </p>
    );
  }

  return (
    <section className="space-y-4 rounded-md border p-4">
      <div>
        <h3 className="font-medium">Product categories</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Select every category this product belongs to. These categories
          will power the Shop filters and navigation.
        </p>
      </div>

      {!data?.categories.length ? (
        <p className="text-sm text-muted-foreground">
          No categories exist yet. Create them in Admin → Product Filters.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.categories.map((category) => (
            <label
              key={category.id}
              className="flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm"
            >
              <input
                type="checkbox"
                checked={selected.includes(category.id)}
                onChange={(event) => {
                  setSelectedIds((current) => {
                    const next = current ?? data.assignedIds;

                    return event.target.checked
                      ? [...next, category.id]
                      : next.filter((id) => id !== category.id);
                  });
                }}
              />
              <span>{category.name}</span>
            </label>
          ))}
        </div>
      )}

      {data?.categories.length ? (
        <Button
          type="button"
          onClick={() => void save()}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save product categories"}
        </Button>
      ) : null}
    </section>
  );
}
