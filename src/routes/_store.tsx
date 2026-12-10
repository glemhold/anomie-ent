import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Instagram, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useSettings } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { CartSheet } from "@/components/store/cart-sheet";

export const Route = createFileRoute("/_store")({ component: StoreLayout });

function StoreLayout() {
  const { data: settings } = useSettings();
  const { count, setOpen } = useCart();
  return (
    <div className="flex min-h-screen flex-col">
      {settings?.announcement ? (
        <div className="bg-primary px-3 py-2 text-center text-[11px] tracking-wide text-primary-foreground">{settings.announcement}</div>
      ) : null}
      <header className="border-b">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 py-3">
          <nav className="flex gap-4 text-xs sm:text-sm">
            <Link to="/shop" className="underline-offset-4 hover:underline">Shop</Link>
            <Link to="/collections" className="hidden underline-offset-4 hover:underline sm:inline">Collections</Link>
          </nav>
          <Link to="/" aria-label="ANOMIE home" className="whitespace-nowrap font-[family-name:var(--font-display)] text-3xl leading-none sm:text-4xl">@anomie_ent</Link>
          <div className="flex justify-end">
            <Button type="button" variant="ghost" className="h-8 gap-1.5 px-0 text-sm" onClick={() => setOpen(true)} aria-label={`Open bag with ${count} items`}>
              <ShoppingBag className="h-5 w-5" /><span>{count}</span>
            </Button>
          </div>
        </div>
        <nav className="flex justify-center gap-5 border-t px-4 py-2 text-[11px] uppercase tracking-wider sm:hidden">
          <Link to="/collections">Collections</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link>
        </nav>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t px-4 py-10 text-center text-xs">
        <nav className="mb-6 flex flex-wrap justify-center gap-x-5 gap-y-2">
          <Link to="/shop" className="hover:underline">Shop</Link>
          <Link to="/about" className="hover:underline">About</Link>
          <Link to="/contact" className="hover:underline">Contact</Link>
          <Link to="/policies" className="hover:underline">Policies</Link>
          <Link to="/admin" className="hover:underline">Owner panel</Link>
        </nav>
        {settings?.instagram_url ? (
          <a href={settings.instagram_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 underline"><Instagram className="h-4 w-4" />@{settings.instagram_handle}</a>
        ) : null}
        <p className="mt-4 text-muted-foreground">© ANOMIE</p>
      </footer>
      <CartSheet />
    </div>
  );
}
