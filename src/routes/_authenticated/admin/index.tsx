import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { money, ORDER_STATUS, PAYMENT_STATUS, PRODUCT_SELECT, type Order, type ProductFull } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/admin/")({ head: () => pageHead("Overview — ANOMIE Admin", "Review ANOMIE orders, payments and inventory alerts."), component: Overview });

function Overview() {
  const { data, isLoading } = useQuery({ queryKey: ["admin-overview"], queryFn: async () => {
    const [orders, products] = await Promise.all([supabase.from("orders").select("*").order("created_at", { ascending: false }), supabase.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false })]);
    if (orders.error) throw orders.error; if (products.error) throw products.error;
    return { orders: orders.data as Order[], products: products.data as unknown as ProductFull[] };
  } });
  if (isLoading || !data) return <p className="text-sm">Loading overview…</p>;
  const lowStock = data.products.flatMap((product) => product.product_variants.filter((variant) => variant.stock <= 3).map((variant) => ({ product, variant })));
  return <div className="mx-auto max-w-7xl"><h1 className="text-2xl">Your store</h1><p className="mt-2 text-sm text-muted-foreground">Manage your next drop and make the storefront yours.</p>
    <div className="mt-6 grid gap-3 md:grid-cols-3"><Link to="/admin/content" className="border bg-primary p-6 text-primary-foreground"><h2 className="text-lg">Customize storefront ↗</h2><p className="mt-2 text-xs leading-5 opacity-75">Change the banner, messages and product grid with a live preview.</p></Link><Link to="/admin/products" className="border bg-background p-6"><h2 className="text-lg">Products & descriptions ↗</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">Add products, prices, sizes, colors and inventory.</p></Link><Link to="/admin/media" className="border bg-background p-6"><h2 className="text-lg">Mockups & images ↗</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">Upload your design mockups and reuse them across your store.</p></Link></div>
    <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4"><Metric label="Total orders" value={data.orders.length} /><Metric label="Revenue recorded" value={money(data.orders.filter((o) => o.order_status !== "cancelled").reduce((sum, o) => sum + Number(o.total), 0))} /><Metric label="Awaiting payment" value={data.orders.filter((o) => o.payment_status === "awaiting_payment").length} /><Metric label="Inventory alerts" value={lowStock.length} /></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2"><section className="border bg-background p-5"><div className="mb-4 flex justify-between"><h2 className="text-lg">Recent orders</h2><Link to="/admin/orders" className="text-xs underline">View all</Link></div>{data.orders.length ? <div className="space-y-3">{data.orders.slice(0, 6).map((order) => <Link key={order.id} to="/admin/orders/$id" params={{ id: order.id }} className="block border-t pt-3 text-sm"><div className="flex justify-between"><span>{order.order_number} · {order.full_name}</span><span>{money(order.total)}</span></div><p className="mt-1 text-xs text-muted-foreground">{ORDER_STATUS[order.order_status]} · {PAYMENT_STATUS[order.payment_status]}</p></Link>)}</div> : <p className="text-sm text-muted-foreground">No orders yet.</p>}</section>
    <section className="border bg-background p-5"><div className="mb-4 flex justify-between"><h2 className="text-lg">Inventory alerts</h2><Link to="/admin/inventory" className="text-xs underline">Manage stock</Link></div>{lowStock.length ? <div className="space-y-3">{lowStock.slice(0, 8).map(({ product, variant }) => <div key={variant.id} className="flex justify-between border-t pt-3 text-sm"><span>{product.name}<span className="block text-xs text-muted-foreground">{[variant.size, variant.color].filter(Boolean).join(" / ")}</span></span><span className={variant.stock === 0 ? "text-destructive" : "text-sale"}>{variant.stock} left</span></div>)}</div> : <p className="text-sm text-muted-foreground">No low-stock variations.</p>}</section></div>
  </div>;
}
function Metric({ label, value }: { label: string; value: string | number }) { return <div className="border bg-background p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-xl sm:text-2xl">{value}</p></div>; }
