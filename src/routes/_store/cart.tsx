import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { pageHead } from "@/lib/seo";
import { money } from "@/lib/store";

export const Route = createFileRoute("/_store/cart")({ head: () => pageHead("Your Bag — ANOMIE", "Review your ANOMIE selections and proceed to checkout."), component: CartPage });

function CartPage() {
  const cart = useCart();
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-8 text-2xl">Your bag</h1>
      {!cart.items.length ? <div className="border-y py-16 text-center"><p className="text-sm text-muted-foreground">Your bag is empty.</p><Button asChild className="mt-5"><Link to="/shop">Continue shopping</Link></Button></div> : <>
        <div>{cart.items.map((item) => <div key={item.variantId} className="flex gap-4 border-t py-5">
          <Link to="/product/$slug" params={{ slug: item.slug }} className="h-28 w-24 shrink-0 bg-muted">{item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-contain" /> : null}</Link>
          <div className="min-w-0 flex-1"><p className="text-sm">{item.name}</p><p className="mt-1 text-xs text-muted-foreground">{[item.size, item.color].filter(Boolean).join(" / ")}</p><p className="mt-2 text-sm">{money(item.price)}</p><div className="mt-3 flex items-center gap-2"><Button size="icon" variant="outline" className="h-8 w-8" onClick={() => cart.update(item.variantId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity"><Minus /></Button><span className="w-6 text-center text-sm">{item.quantity}</span><Button size="icon" variant="outline" className="h-8 w-8" onClick={() => cart.update(item.variantId, item.quantity + 1)} disabled={item.quantity >= item.maxStock || item.quantity >= 20} aria-label="Increase quantity"><Plus /></Button><Button size="icon" variant="ghost" className="ml-auto" onClick={() => cart.remove(item.variantId)} aria-label={`Remove ${item.name}`}><Trash2 /></Button></div></div>
          <p className="text-sm">{money(item.price * item.quantity)}</p>
        </div>)}</div>
        <div className="border-y py-5"><div className="flex justify-between"><span>Subtotal</span><span>{money(cart.subtotal)}</span></div><p className="mt-2 text-xs text-muted-foreground">Discounts can be applied at checkout. Shipping is arranged through Instagram.</p></div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><Button asChild variant="outline"><Link to="/shop">Continue shopping</Link></Button><Button asChild><Link to="/checkout">Proceed to checkout</Link></Button></div>
      </>}
    </div>
  );
}
