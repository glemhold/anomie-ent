import { createFileRoute, Link } from "@tanstack/react-router";
import deerBanner from "@/assets/anomie-deer-banner.jpeg.asset.json";
import { ProductCard } from "@/components/store/product-card";
import { pageHead } from "@/lib/seo";
import { usePublicProducts, useSettings } from "@/lib/store";

export const Route = createFileRoute("/_store/")({
  head: () => pageHead("ANOMIE — Independent Streetwear", "Shop the latest ANOMIE streetwear drop and order directly through the store."),
  component: Home,
});

function Home() {
  const { data: settings } = useSettings();
  const { data: products, isLoading } = usePublicProducts();
  return (
    <div>
      <section className="relative bg-background">
        <img src={settings?.hero_image || deerBanner.url} alt="Two deer with the @anomie_ent signature" className="mx-auto h-[68vh] min-h-[440px] w-full object-contain" />
      </section>
      {settings?.promo ? <div className="bg-primary px-3 py-2 text-center text-[11px] text-primary-foreground">{settings.promo}</div> : null}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex items-end justify-between">
          <h1 className="text-xl lowercase">{settings?.home_heading ?? "latest drop"}</h1>
          <Link to="/shop" className="text-xs underline underline-offset-4">Shop all</Link>
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : !products?.length ? (
          <div className="border-y py-16 text-center"><p className="text-sm text-muted-foreground">No products yet — new drop coming soon.</p></div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </section>
    </div>
  );
}
