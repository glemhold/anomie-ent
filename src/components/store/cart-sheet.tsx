import { Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/store";

export function CartSheet() {
  const cart = useCart();
  return (
    <Sheet open={cart.open} onOpenChange={cart.setOpen}>
      <SheetContent className="flex w-full max-w-md flex-col p-0">
        <SheetHeader className="border-b p-5 text-left">
          <SheetTitle>Your bag ({cart.count})</SheetTitle>
          <SheetDescription>Payment and shipping are arranged through Instagram.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-5">
          {cart.items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-muted-foreground">Your bag is empty.</p>
              <Button asChild variant="outline" className="mt-5" onClick={() => cart.setOpen(false)}>
                <Link to="/shop">Shop all</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              {cart.items.map((item) => (
                <div key={item.variantId} className="flex gap-3 border-b pb-5">
                  <div className="h-24 w-20 shrink-0 bg-muted">
                    {item.image ? <img src={item.image} alt="" className="h-full w-full object-contain" /> : null}
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p>{item.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{[item.size, item.color].filter(Boolean).join(" / ")}</p>
                    <p className="mt-1">{money(item.price)}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => cart.update(item.variantId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label={`Decrease ${item.name} quantity`}><Minus /></Button>
                      <span className="w-5 text-center text-xs">{item.quantity}</span>
                      <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => cart.update(item.variantId, item.quantity + 1)} disabled={item.quantity >= item.maxStock || item.quantity >= 20} aria-label={`Increase ${item.name} quantity`}><Plus /></Button>
                      <Button variant="ghost" size="icon" className="ml-auto h-7 w-7" onClick={() => cart.remove(item.variantId)} aria-label={`Remove ${item.name}`}><Trash2 /></Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {cart.items.length ? (
          <div className="border-t p-5">
            <div className="mb-4 flex justify-between text-sm"><span>Subtotal</span><span>{money(cart.subtotal)}</span></div>
            <Button asChild className="w-full" onClick={() => cart.setOpen(false)}><Link to="/checkout">Checkout</Link></Button>
            <Button asChild variant="link" className="mt-2 w-full" onClick={() => cart.setOpen(false)}><Link to="/cart">View bag</Link></Button>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
