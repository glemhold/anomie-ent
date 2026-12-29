
import { useState } from "react";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ChevronDown, Instagram, Menu, ShoppingBag } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useCart } from "@/lib/cart";
import { useSettings } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { CartSheet } from "@/components/store/cart-sheet";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { storefrontFont } from "@/lib/store-design";
import { StoreAudioPlayer } from "@/components/store/store-media";
import { StoreIntro } from "@/components/store/store-intro";
import { StorefrontRealtimeSync } from "@/lib/store-realtime";
import { supabase } from "@/integrations/supabase/client";

type FilterCategory = {
  id: string;
  name: string;
  slug: string;
  position: number;
};

export const Route = createFileRoute("/_store")({
  component: StoreLayout,
});

function StoreLayout() {
  const { data: settings } = useSettings();
  const { count, setOpen } = useCart();
  const [shopExpanded, setShopExpanded] = useState(false);

  const { data: isAdmin = false } = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_admin");
      if (error) throw error;
      return Boolean(data);
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["public-product-filter-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_filter_categories" as any)
        .select("id, name, slug, position")
        .order("position", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;
      return (data ?? []) as FilterCategory[];
    },
  });

  const font = storefrontFont(settings ?? {});
  const styleEnabled = settings?.style_page_enabled !== "false";

  return (
    <div
      className="storefront flex min-h-screen flex-col"
      style={{ fontFamily: font.family }}
    >
      <StorefrontRealtimeSync />

      <StoreIntro
        url={settings?.["intro_video_url"]}
        enabled={settings?.["intro_video_enabled"]}
        playMode={settings?.["intro_video_play_mode"]}
      />

      {settings?.announcement ? (
        <div className="bg-primary px-3 py-2 text-center text-[11px] tracking-wide text-primary-foreground">
          {settings.announcement}
        </div>
      ) : null}

      <header className="border-b">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 py-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Open navigation menu"
              >
                <Menu />
              </Button>
            </SheetTrigger>

            <SheetContent side="left" className="w-[min(85vw,22rem)]">
              <SheetHeader className="mb-6 text-left">
                <SheetTitle>ANOMIE</SheetTitle>
                <SheetDescription>Explore the store</SheetDescription>
              </SheetHeader>

              <nav aria-label="Main navigation" className="flex flex-col">
                <div className="border-b">
                  <button
                    type="button"
                    onClick={() => setShopExpanded((expanded) => !expanded)}
                    aria-expanded={shopExpanded}
                    className="flex w-full items-center justify-between py-3 text-left text-sm hover:underline"
                  >
                    <span>Shop</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        shopExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {shopExpanded && (
                    <div className="mb-3 ml-3 flex flex-col border-l pl-4">
                      <SheetClose asChild>
                        <Link
                          to="/shop"
                          search={{ category: "all" }}
                          className="py-2 text-sm text-muted-foreground hover:text-foreground hover:underline"
                        >
                          Shop All
                        </Link>
                      </SheetClose>

                      {categories.map((category) => (
                        <SheetClose asChild key={category.id}>
                          <Link
                            to="/shop"
                            search={{ category: category.slug }}
                            className="py-2 text-sm text-muted-foreground hover:text-foreground hover:underline"
                          >
                            {category.name}
                          </Link>
                        </SheetClose>
                      ))}
                    </div>
                  )}
                </div>

                {([
                  ["/style", "STYLE"],
                  ["/collections", "Collections"],
                  ["/about", "About"],
                  ["/policies", "Policies"],
                  ["/contact", "Contact"],
                ] as const)
                  .filter(([to]) => to !== "/style" || styleEnabled)
                  .map(([to, label]) => (
                    <SheetClose asChild key={to}>
                      <Link
                        to={to}
                        className="border-b py-3 text-sm hover:underline"
                      >
                        {label}
                      </Link>
                    </SheetClose>
                  ))}

                {isAdmin ? (
                  <SheetClose asChild>
                    <Link
                      to="/admin"
                      className="border-b py-3 text-sm hover:underline"
                    >
                      Owner panel
                    </Link>
                  </SheetClose>
                ) : null}
              </nav>
            </SheetContent>
          </Sheet>

          <Link
            to="/"
            aria-label="ANOMIE home"
            className="whitespace-nowrap text-center text-3xl leading-none sm:text-4xl"
          >
            @anomie_ent
          </Link>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              className="h-8 gap-1.5 px-0 text-sm"
              onClick={() => setOpen(true)}
              aria-label={`Open bag with ${count} items`}
            >
              <ShoppingBag className="h-5 w-5" />
              <span>{count}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <StoreAudioPlayer
        url={settings?.["audio_url"]}
        playlistJson={settings?.["radio_playlist"]}
      />

      <footer className="border-t px-4 py-10 text-center text-xs">
        <nav className="mb-6 flex flex-wrap justify-center gap-x-5 gap-y-2">
          <Link to="/shop" search={{ category: "all" }} className="hover:underline">
            Shop
          </Link>

          {styleEnabled ? (
            <Link to="/style" className="hover:underline">
              STYLE
            </Link>
          ) : null}

          <Link to="/about" className="hover:underline">
            About
          </Link>
          <Link to="/contact" className="hover:underline">
            Contact
          </Link>
          <Link to="/policies" className="hover:underline">
            Policies
          </Link>

          {isAdmin ? (
            <Link to="/admin" className="hover:underline">
              Owner panel
            </Link>
          ) : null}
        </nav>

        {settings?.instagram_url ? (
          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 underline"
          >
            <Instagram className="h-4 w-4" />
            @{settings.instagram_handle}
          </a>
        ) : null}

        <p className="mt-4 text-muted-foreground">© ANOMIE</p>
      </footer>

      <CartSheet />
    </div>
  );
}
