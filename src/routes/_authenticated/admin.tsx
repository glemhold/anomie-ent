
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Store, PanelsTopLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

const nav = [
  ["/admin", "Overview"],
  ["/admin/orders", "Orders"],
  ["/admin/products", "Products"],
  ["/admin/collections", "Collections"],
  ["/admin/product-filters", "Product Filters"],
  ["/admin/latest-arrivals", "Latest Arrivals"],
  ["/admin/customers", "Customers"],
  ["/admin/inventory", "Inventory"],
  ["/admin/discounts", "Discounts"],
  ["/admin/media", "Media"],
  ["/admin/content", "Store editor"],
] as const;

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("Admin — ANOMIE", "Manage the ANOMIE store."),
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const client = useQueryClient();

  const {
    data: isAdmin,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_admin");
      if (error) throw error;
      return Boolean(data);
    },
  });

  async function signOut() {
    await client.cancelQueries();
    client.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm">
        Checking access…
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-md text-center">
          <h1 className="text-xl">Administrator access required</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {error
              ? "Could not verify access. Please sign out and try again."
              : "Use Continue with Lovable with the verified owner account, glemalicious@gmail.com. Other accounts cannot edit this store."}
          </p>
          <Button className="mt-5" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link
            to="/admin"
            className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl"
          >
            @anomie_ent
          </Link>

          <div className="flex flex-wrap justify-end gap-1">
            <Button asChild variant="default" size="sm">
              <Link to="/admin/content">
                <PanelsTopLeft />
                Edit store
              </Link>
            </Button>

            <Button asChild variant="ghost" size="sm">
              <Link to="/">
                <Store />
                Store
              </Link>
            </Button>

            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut />
              Sign out
            </Button>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {nav.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/admin" }}
              className="whitespace-nowrap px-3 py-2 text-xs"
              activeProps={{
                className: "bg-primary text-primary-foreground",
              }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}

