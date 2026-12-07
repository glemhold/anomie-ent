import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/store/product-card";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { useCollectionProducts } from "@/lib/store";

export const Route = createFileRoute("/_store/collections/$slug")({
  head: () => pageHead("Collection — ANOMIE", "Shop this ANOMIE collection and its latest release."),
  component: CollectionPage,
});

function CollectionPage() {
  const { slug } = Route.useParams();
  const { data: collection, isLoading } = useQuery({
    queryKey: ["collection", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("collections").select("*").eq("slug", slug).eq("published", true).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const { data: products = [], isLoading: productsLoading } = useCollectionProducts(collection?.id ?? "");
  if (isLoading) return <p className="p-8 text-sm">Loading…</p>;
  if (!collection) return <div className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-xl">Collection not found</h1></div>;
  return (
    <div>
      {collection.banner_url ? <img src={collection.banner_url} alt="" className="max-h-[55vh] w-full object-cover" /> : null}
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl">{collection.name}</h1>
        {collection.release_info ? <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">{collection.release_info}</p> : null}
        <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-6">{collection.description}</p>
        <div className="mt-8">{productsLoading ? <p className="text-sm">Loading…</p> : products.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <p className="border-y py-16 text-center text-sm text-muted-foreground">No available products in this collection.</p>}</div>
      </div>
    </div>
  );
}
