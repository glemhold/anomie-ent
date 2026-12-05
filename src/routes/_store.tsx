import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useSettings } from "@/lib/store";

export const Route = createFileRoute("/_store")({ component: StoreLayout });

function StoreLayout() {
  const { data: s } = useSettings();
  const { count } = useCart();
  return (
    <div className="flex min-h-screen flex-col">
      {s?.announcement ? (
        <div className="bg-primary py-2 text-center text-xs tracking-wide text-primary-foreground">{s.announcement}</div>
      ) : null}
      <header className="border-b">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 py-4">
          <nav className="flex gap-5 text-sm"><Link to="/" className="underline-offset-4 hover:underline">Home</Link></nav>
          <Link to="/" className="font-[family-name:var(--font-display)] text-3xl">Anomie</Link>
          <div className="flex justify-end text-sm"><span className="flex items-center gap-1"><ShoppingBag className="h-5 w-5" />{count}</span></div>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        {s?.instagram_url ? <a href={s.instagram_url} target="_blank" rel="noreferrer" className="underline">@{s.instagram_handle}</a> : null}
        <p className="mt-2">© ANOMIE</p>
      </footer>
    </div>
  );
}
