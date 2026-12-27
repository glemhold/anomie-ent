
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/admin/field";
import { supabase } from "@/integrations/supabase/client";
import {
  useSettings,
  usePublicProducts,
  type ProductFull,
} from "@/lib/store";
import { saveAndVerifySettings } from "@/lib/store-settings";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute(
  "/_authenticated/admin/latest-arrivals"
)({
  head: () =>
    pageHead(
      "Latest Arrivals — ANOMIE Admin",
      "Control homepage Latest Arrivals products."
    ),
  component: LatestArrivals,
});

function parseIds(value?: string): string[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function LatestArrivals() {
  const client = useQueryClient();

  const {
    data: settings,
    isLoading: settingsLoading,
    error: settingsError,
    refetch,
  } = useSettings();

  const {
    data: products = [],
    isLoading: productsLoading,
    error: productsError,
  } = usePublicProducts();

  const [limit, setLimit] = useState("6");
  const [includedIds, setIncludedIds] = useState<string[]>([]);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;

    const savedLimit = Number.parseInt(
      settings["latest_arrivals_limit"] || "6",
      10
    );

    setLimit(
      String(
        Number.isFinite(savedLimit)
          ? Math.min(24, Math.max(1, savedLimit))
          : 6
      )
    );

    setIncludedIds(
      parseIds(settings["latest_arrivals_included_ids"])
    );

    setExcludedIds(
      parseIds(settings["latest_arrivals_excluded_ids"])
    );
  }, [settings]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return products;

    return products.filter((product) =>
      product.name.toLowerCase().includes(term)
    );
  }, [products, search]);

  const includedProducts = useMemo(
    () =>
      includedIds
        .map((id) => products.find((product) => product.id === id))
        .filter((product): product is ProductFull => Boolean(product)),
    [includedIds, products]
  );

  const excludedProducts = useMemo(
    () =>
      excludedIds
        .map((id) => products.find((product) => product.id === id))
        .filter((product): product is ProductFull => Boolean(product)),
    [excludedIds, products]
  );

  function includeProduct(id: string) {
    setExcludedIds((current) => current.filter((item) => item !== id));
    setIncludedIds((current) =>
      current.includes(id) ? current : [...current, id]
    );
  }

  function excludeProduct(id: string) {
    setIncludedIds((current) => current.filter((item) => item !== id));
    setExcludedIds((current) =>
      current.includes(id) ? current : [...current, id]
    );
  }

  function restoreAutomatic(id: string) {
    setIncludedIds((current) => current.filter((item) => item !== id));
    setExcludedIds((current) => current.filter((item) => item !== id));
  }

  async function save() {
    if (!settings) {
      toast.error("Store settings have not loaded yet.");
      return;
    }

    const parsedLimit = Number.parseInt(limit, 10);

    if (
      !Number.isFinite(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 24
    ) {
      toast.error("Choose a product limit between 1 and 24.");
      return;
    }

    setSaving(true);

    const nextSettings = {
      ...settings,
      latest_arrivals_limit: String(parsedLimit),
      latest_arrivals_included_ids: JSON.stringify(includedIds),
      latest_arrivals_excluded_ids: JSON.stringify(excludedIds),
    };

    let writeAttempted = false;

    try {
      const persisted = await saveAndVerifySettings(
        nextSettings,
        async (rows) => {
          writeAttempted = true;

          const result = await supabase
            .from("site_settings")
            .upsert(
              rows.map(({ key, value }) => ({
                key,
                value,
                updated_at: new Date().toISOString(),
              }))
            );

          if (result.error) throw result.error;
        },
        async () => {
          const result = await supabase
            .from("site_settings")
            .select("key,value");

          if (result.error) throw result.error;
          return result.data ?? [];
        }
      );

      client.setQueryData(["settings"], persisted);

      toast.success("Latest Arrivals settings saved.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save Latest Arrivals settings."
      );

      if (writeAttempted) {
        await refetch();
      }
    } finally {
      setSaving(false);
    }
  }

  if (settingsLoading || productsLoading) {
    return <p className="text-sm">Loading Latest Arrivals settings…</p>;
  }

  if (settingsError || productsError || !settings) {
    return (
      <div className="border border-destructive p-4 text-sm">
        Could not load the settings or products. Refresh the page and try
        again.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            Store management
          </p>
          <h1 className="mt-1 text-2xl">Latest Arrivals</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Control which published products are selected for your homepage.
          </p>
        </div>

        <Button onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>

      <section className="space-y-4 border bg-background p-5">
        <h2 className="text-lg">Display settings</h2>

        <Field
          label="Maximum products displayed"
          hint="Choose between 1 and 24 products. Default: 6."
        >
          <Input
            type="number"
            min="1"
            max="24"
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
          />
        </Field>

        <p className="text-xs text-muted-foreground">
          Manual additions will take priority over automatic products.
          Excluded products will not be selected automatically.
        </p>
      </section>

      <section className="space-y-4 border bg-background p-5">
        <div>
          <h2 className="text-lg">Manually add products</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Add older published products to Latest Arrivals.
          </p>
        </div>

        <Input
          placeholder="Search published products…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <div className="max-h-96 space-y-2 overflow-y-auto">
          {filteredProducts.map((product) => {
            const included = includedIds.includes(product.id);
            const excluded = excludedIds.includes(product.id);

            return (
              <div
                key={product.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm">{product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {included
                      ? "Manually added"
                      : excluded
                        ? "Excluded"
                        : "Automatic selection"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={included ? "default" : "outline"}
                    onClick={() =>
                      included
                        ? restoreAutomatic(product.id)
                        : includeProduct(product.id)
                    }
                  >
                    {included ? "Remove manual add" : "Add"}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant={excluded ? "destructive" : "outline"}
                    onClick={() =>
                      excluded
                        ? restoreAutomatic(product.id)
                        : excludeProduct(product.id)
                    }
                  >
                    {excluded ? "Restore" : "Exclude"}
                  </Button>
                </div>
              </div>
            );
          })}

          {!filteredProducts.length && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No matching published products.
            </p>
          )}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="border bg-background p-5">
          <h2 className="text-base">Manual additions</h2>
          <p className="mb-3 mt-1 text-xs text-muted-foreground">
            These products receive priority in the homepage selection.
          </p>

          {includedProducts.length ? (
            <ul className="space-y-2">
              {includedProducts.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span>{product.name}</span>
                  <button
                    type="button"
                    className="text-xs underline"
                    onClick={() => restoreAutomatic(product.id)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No manual additions.
            </p>
          )}
        </div>

        <div className="border bg-background p-5">
          <h2 className="text-base">Excluded products</h2>
          <p className="mb-3 mt-1 text-xs text-muted-foreground">
            These products are kept in your store and collections, but excluded
            from Latest Arrivals.
          </p>

          {excludedProducts.length ? (
            <ul className="space-y-2">
              {excludedProducts.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span>{product.name}</span>
                  <button
                    type="button"
                    className="text-xs underline"
                    onClick={() => restoreAutomatic(product.id)}
                  >
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No excluded products.
            </p>
          )}
        </div>
      </section>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}
