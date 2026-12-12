import type { CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import deer from '@/assets/anomie-deer-banner.jpeg.asset.json';
import { ProductCard } from './product-card';
import { enabledPaymentMethods, PAYMENT_METHODS, storeDesign } from '@/lib/store-design';
import { StoreVideo } from './store-media';
import type { ProductFull } from '@/lib/store';

export function Homepage({ settings = {}, products = [], loading = false, editing = false, onSelect }: { settings?: Record<string, string>; products?: ProductFull[]; loading?: boolean; editing?: boolean; onSelect?: (section: 'banner' | 'products') => void }) {
  const design = storeDesign(settings);
  const paymentMethods = enabledPaymentMethods(settings);
  const bannerHasCopy = design.showBannerCopy && (settings["hero_title"] || settings["hero_subtitle"]);
  return <div className="anomie-home">
    {design.showBanner && <section className="relative bg-background">
      <img src={settings['hero_image'] || deer.url} alt="ANOMIE homepage banner" width={1600} height={1000} fetchPriority="high" className="mx-auto w-full" style={{ height: design.bannerHeight, maxHeight: '75vh', minHeight: 300, objectFit: design.bannerFit }} />
      {(bannerHasCopy || (design.showPaymentMethods && paymentMethods.length > 0)) && <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/50 via-transparent to-transparent p-6 text-white sm:p-10">
        <div className="max-w-xl">
          {design.showBannerCopy && settings["hero_title"] && <h2 className="text-3xl sm:text-5xl">{settings["hero_title"]}</h2>}
          {design.showBannerCopy && settings["hero_subtitle"] && <p className="mt-2 text-sm sm:text-base">{settings["hero_subtitle"]}</p>}
          {design.showPaymentMethods && paymentMethods.length > 0 && <p className="mt-4 text-xs">Payment options: {PAYMENT_METHODS.filter(method => paymentMethods.includes(method.value)).map(method => method.label).join(" · ")}</p>}
        </div>
      </div>}
      {editing && <button type="button" onClick={() => onSelect?.('banner')} className="absolute left-4 top-4 border bg-background px-3 py-2 text-xs shadow-sm">Edit banner</button>}
    </section>}
    <StoreVideo url={settings["video_url"]} placement={settings["video_placement"]} activePlacement="home" />
    {settings['promo'] && <div className="bg-primary px-3 py-2 text-center text-[11px] text-primary-foreground">{settings['promo']}</div>}
    {design.showProducts && <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex items-end justify-between gap-3"><h1 className="text-xl lowercase">{settings['home_heading'] ?? 'latest drop'}</h1>{editing ? <button type="button" className="text-xs underline" onClick={() => onSelect?.('products')}>Edit product grid</button> : <Link to="/shop" className="text-xs underline underline-offset-4">Shop all</Link>}</div>
      {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : !products.length ? <div className="border-y py-16 text-center"><p className="text-sm text-muted-foreground">No products yet — new drop coming soon.</p>{editing && <Link to="/admin/products" className="mt-4 inline-block text-sm underline">Add your first product</Link>}</div> : <div className="anomie-product-grid grid grid-cols-2 gap-x-4 gap-y-8" data-testid="homepage-product-grid" style={{ '--catalog-columns': design.columns } as CSSProperties}>{products.map(product => <ProductCard key={product.id} product={product} />)}</div>}
    </section>}
  </div>;
}
