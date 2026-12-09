import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LogOut, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

const nav = [
  ["/admin", "Overview"], ["/admin/orders", "Orders"], ["/admin/products", "Products"], ["/admin/collections", "Collections"],
  ["/admin/customers", "Customers"], ["/admin/inventory", "Inventory"], ["/admin/discounts", "Discounts"], ["/admin/media", "Media"], ["/admin/content", "Content"],
] as const;

export const Route = createFileRoute("/_authenticated/admin")({ head: () => pageHead("Admin — ANOMIE", "Manage the ANOMIE store."), component: AdminLayout });

function AdminLayout() {
  const navigate = useNavigate();
  const { data: isAdmin, isLoading } = useQuery({ queryKey: ["is-admin"], queryFn: async () => { const { data, error } = await supabase.rpc("is_admin"); if (error) throw error; return Boolean(data); } });
  async function signOut() { await supabase.auth.signOut(); await navigate({ to: "/auth" }); }
  if (isLoading) return <div className="flex min-h-screen items-center justify-center text-sm">Checking access…</div>;
  if (!isAdmin) return <div className="flex min-h-screen items-center justify-center px-4"><div className="max-w-md text-center"><h1 className="text-xl">Administrator access required</h1><p className="mt-3 text-sm text-muted-foreground">This account does not have permission to manage the store.</p><Button className="mt-5" onClick={signOut}>Sign out</Button></div></div>;
  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="flex items-center justify-between gap-3 px-4 py-3"><Link to="/admin" className="font-[family-name:var(--font-display)] text-3xl">@anomie_ent</Link><div className="flex gap-1"><Button asChild variant="ghost" size="sm"><Link to="/"><Store />Store</Link></Button><Button variant="ghost" size="sm" onClick={signOut}><LogOut />Sign out</Button></div></div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">{nav.map(([to, label]) => <Link key={to} to={to} activeOptions={{ exact: to === "/admin" }} className="whitespace-nowrap px-3 py-2 text-xs" activeProps={{ className: "bg-primary text-primary-foreground" }}>{label}</Link>)}</nav>
      </header>
      <main className="p-4 sm:p-6"><Outlet /></main>
    </div>
  );
}
