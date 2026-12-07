import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Instagram } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { money, PAYMENT_LABEL, useSettings } from "@/lib/store";

type Confirmation = { order_number: string; full_name: string; payment_method: string; subtotal: number; discount_amount: number; discount_code: string | null; total: number; created_at: string; items: { product_name: string; size: string; color: string; quantity: number; unit_price: number; image_url: string | null }[] };

export const Route = createFileRoute("/_store/order/$number")({
  validateSearch: z.object({ token: z.string().uuid().catch("") }),
  head: () => pageHead("Order Confirmed — ANOMIE", "Your ANOMIE order has been recorded. Continue to Instagram to arrange payment and shipping."),
  component: OrderConfirmation,
});

function OrderConfirmation() {
  const { number } = Route.useParams();
  const { token } = Route.useSearch();
  const { data: settings } = useSettings();
  const { data: order, isLoading } = useQuery({
    queryKey: ["order-confirmation", number, token],
    enabled: Boolean(token),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_order_confirmation", { _number: number, _token: token });
      if (error) throw error;
      return data as Confirmation | null;
    },
  });
  if (isLoading) return <p className="p-8 text-sm">Loading your order…</p>;
  if (!order) return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-xl">Order not found</h1><p className="mt-3 text-sm text-muted-foreground">This confirmation link is incomplete or no longer valid.</p><Button asChild className="mt-5"><Link to="/shop">Return to shop</Link></Button></div>;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">Order received</p>
      <h1 className="mt-2 text-3xl">Thank you, {order.full_name}.</h1>
      <p className="mt-4 text-sm leading-6">Your order <strong>{order.order_number}</strong> has been saved. Contact ANOMIE on Instagram to arrange {PAYMENT_LABEL[order.payment_method]} payment and shipping.</p>
      <Button asChild size="lg" className="mt-6 w-full"><a href={settings?.instagram_url ?? "https://instagram.com/anomie_ent"} target="_blank" rel="noreferrer"><Instagram />Message @anomie_ent on Instagram</a></Button>
      <div className="mt-8 border p-5"><h2 className="mb-5 text-lg">Order summary</h2><div className="space-y-4">{order.items.map((item, index) => <div key={`${item.product_name}-${index}`} className="flex gap-3 text-sm"><div className="h-16 w-14 shrink-0 bg-muted">{item.image_url ? <img src={item.image_url} alt="" className="h-full w-full object-contain" /> : null}</div><div className="flex-1"><p>{item.product_name}</p><p className="text-xs text-muted-foreground">{[item.size, item.color].filter(Boolean).join(" / ")} · Qty {item.quantity}</p></div><span>{money(Number(item.unit_price) * item.quantity)}</span></div>)}</div><div className="mt-5 space-y-2 border-t pt-4 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>{Number(order.discount_amount) > 0 ? <div className="flex justify-between"><span>Discount {order.discount_code ? `(${order.discount_code})` : ""}</span><span>−{money(order.discount_amount)}</span></div> : null}<div className="flex justify-between border-t pt-3 text-base"><span>Total</span><span>{money(order.total)}</span></div><div className="flex justify-between text-muted-foreground"><span>Payment</span><span>{PAYMENT_LABEL[order.payment_method]}</span></div></div></div>
      <Button asChild variant="link" className="mt-5 w-full"><Link to="/shop">Continue shopping</Link></Button>
    </div>
  );
}
