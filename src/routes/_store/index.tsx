import { createFileRoute } from "@tanstack/react-router";
import hero from "@/assets/hero.jpg.asset.json";
import { effectivePrice, money, sortedImages, usePublicProducts, useSettings } from "@/lib/store";

export const Route = createFileRoute("/_store/")({ component: Home });

function Home() {
  const { data: s } = useSettings();
  const { data: products, isLoading } = usePublicProducts();
  return (
    <div>
      <section className="relative">
        <img src={s?.hero_image || hero.url} alt="ANOMIE campaign" className="h-[70vh] w-full object-cover" />
        {s?.promo ? <div className="bg-primary py-1.5 text-center text-xs text-primary-foreground">{s.promo}</div> : null}
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-6 text-xl">{s?.home_heading ?? "latest drop"}</h2>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : !products?.length ? (
          <p className="text-sm text-muted-foreground">No products yet — new drop coming soon.</p>
        ) : (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
            {products.map((p) => {
              const img = sortedImages(p.product_images)[0];
              return (
                <div key={p.id}>
                  <div className="aspect-square bg-muted">{img ? <img src={img.url} alt={p.name} className="h-full w-full object-contain" /> : null}</div>
                  <p className="mt-3 text-sm">{p.name}</p>
                  <p className="text-sm">
                    {p.sale_price != null ? <span className="mr-2 text-xs text-muted-foreground line-through">{money(p.price)}</span> : null}
                    {money(effectivePrice(p))}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
