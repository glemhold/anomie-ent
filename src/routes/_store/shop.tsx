


import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/store/product-card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pageHead } from "@/lib/seo";
import {
  effectivePrice,
  isSoldOut,
  usePublicProducts,
  usePublicCollections,
  useSettings,
} from "@/lib/store";
import { StoreVideo } from "@/components/store/store-media";
import { supabase } from "@/integrations/supabase/client";

type FilterCategory = {
  id: string;
  name: string;
  slug: string;
  position: number;
};

type ProductCategoryAssignment = {
  product_id: string;
  category_id: string;
};

export const Route = createFileRoute("/_store/shop")({
  head: () =>
    pageHead(
      "Shop All — ANOMIE",
      "Browse all available ANOMIE clothing. Search and filter by category, size, color, price and availability."
    ),
  component: Shop,
});

function Shop() {
  const { data: products = [], isLoading } = usePublicProducts();
  const { data: settings = {} } = useSettings();
  const { data: collections = [] } = usePublicCollections();

  const { data: collectionLinks = [] } = useQuery({
    queryKey: ["shop-collection-links"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_collections")
        .select("product_id, collection_id");

      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: filterCategories = [], isLoading: categoriesLoading } =
    useQuery({
      queryKey: ["public-product-filter-categories"],
      queryFn: async () => {
        const { data, error } = await supabase
          .from("product_filter_categories" as any)
          .select("id, name, slug, position")
          .order("position")
          .order("name");

        if (error) throw error;
        return (data ?? []) as FilterCategory[];
      },
    });

  const { data: productCategoryAssignments = [] } = useQuery({
    queryKey: ["public-product-filter-assignments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_filter_assignments" as any)
        .select("product_id, category_id");

      if (error) throw error;
      return (data ?? []) as ProductCategoryAssignment[];
    },
  });

  const [search, setSearch] = useState("");
  const [size, setSize] = useState("all");
  const [color, setColor] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [price, setPrice] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [collectionCategory, setCollectionCategory] = useState("all");

  const sizes = useMemo(
    () =>
      [
        ...new Set(
          products
            .flatMap((p) =>
              p.product_variants
                .filter((v) => v.stock > 0)
                .map((v) => v.size)
            )
            .filter(Boolean)
        ),
      ].sort(),
    [products]
  );

  const colors = useMemo(
    () =>
      [
        ...new Set(
          products
            .flatMap((p) =>
              p.product_variants
                .filter((v) => v.stock > 0)
                .map((v) => v.color)
            )
            .filter(Boolean)
        ),
      ].sort(),
    [products]
  );

  const filtered = products.filter((product) => {
    const matchesSearch =
      `${product.name} ${product.description} ${product.tags.join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesSize =
      size === "all" ||
      product.product_variants.some(
        (v) => v.size === size && v.stock > 0
      );

    const matchesColor =
      color === "all" ||
      product.product_variants.some(
        (v) => v.color === color && v.stock > 0
      );

    const matchesAvailability =
      availability === "all" ||
      (availability === "available"
        ? !isSoldOut(product)
        : isSoldOut(product));

    const value = effectivePrice(product);

    const matchesPrice =
      price === "all" ||
      (price === "under50"
        ? value < 50
        : price === "50to100"
          ? value >= 50 && value <= 100
          : value > 100);

    const matchesCollection =
      collectionCategory === "all" ||
      collectionLinks.some(
        (link) =>
          link.product_id === product.id &&
          link.collection_id === collectionCategory
      );

    const matchesFilterCategory =
      filterCategory === "all" ||
      productCategoryAssignments.some(
        (assignment) =>
          assignment.product_id === product.id &&
          assignment.category_id === filterCategory
      );

    return (
      matchesSearch &&
      matchesSize &&
      matchesColor &&
      matchesAvailability &&
      matchesPrice &&
      matchesCollection &&
      matchesFilterCategory
    );
  });

  const shopCollections = collections.filter(
    (collection) => collection.show_in_shop
  );

  return (
    <>
      <StoreVideo
        url={settings["video_url"]}
        placement={settings["video_placement"]}
        activePlacement="shop"
      />

      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl">Shop all</h1>

        {filterCategories.length > 0 && (
          <div className="my-5 border-b pb-5">
            <p className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">
              Shop by category
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFilterCategory("all")}
                className={`border px-4 py-2 text-xs transition ${
                  filterCategory === "all"
                    ? "bg-foreground text-background"
                    : "bg-background hover:bg-muted"
                }`}
              >
                All
              </button>

              {filterCategories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilterCategory(item.id)}
                  className={`border px-4 py-2 text-xs transition ${
                    filterCategory === item.id
                      ? "bg-foreground text-background"
                      : "bg-background hover:bg-muted"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {shopCollections.length > 0 && (
          <div className="my-5 flex flex-wrap gap-2 border-b pb-5">
            <button
              type="button"
              onClick={() => setCollectionCategory("all")}
              className={`border px-4 py-2 text-xs transition ${
                collectionCategory === "all"
                  ? "bg-foreground text-background"
                  : "bg-background hover:bg-muted"
              }`}
            >
              All collections
            </button>

            {shopCollections.map((collection) => (
              <button
                key={collection.id}
                type="button"
                onClick={() => setCollectionCategory(collection.id)}
                className={`border px-4 py-2 text-xs transition ${
                  collectionCategory === collection.id
                    ? "bg-foreground text-background"
                    : "bg-background hover:bg-muted"
                }`}
              >
                {collection.name}
              </button>
            ))}
          </div>
        )}

        <div className="my-6 grid gap-3 border-y py-5 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            placeholder="Search products"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {filterCategories.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={size} onValueChange={setSize}>
            <SelectTrigger>
              <SelectValue placeholder="Size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sizes</SelectItem>
              {sizes.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={color} onValueChange={setColor}>
            <SelectTrigger>
              <SelectValue placeholder="Color" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All colors</SelectItem>
              {colors.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={price} onValueChange={setPrice}>
            <SelectTrigger>
              <SelectValue placeholder="Price" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All prices</SelectItem>
              <SelectItem value="under50">Under $50</SelectItem>
              <SelectItem value="50to100">$50–$100</SelectItem>
              <SelectItem value="over100">Over $100</SelectItem>
            </SelectContent>
          </Select>

          <Select value={availability} onValueChange={setAvailability}>
            <SelectTrigger>
              <SelectValue placeholder="Availability" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All availability</SelectItem>
              <SelectItem value="available">In stock</SelectItem>
              <SelectItem value="soldout">Sold out</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="mb-5 text-xs text-muted-foreground">
          {filtered.length}{" "}
          {filtered.length === 1 ? "product" : "products"}
        </p>

        {isLoading || categoriesLoading ? (
          <p className="text-sm">Loading…</p>
        ) : filtered.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No products match these filters.
          </p>
        )}
      </div>
    </>
  );
}
