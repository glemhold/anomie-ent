import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { money, ORDER_STATUS, PAYMENT_LABEL, PAYMENT_STATUS, type Order } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/admin/orders/")({ head: () => pageHead("Orders — ANOMIE Admin", "Search orders and manage payment and fulfillment statuses."), component: Orders });
function Orders() {
  const [search, setSearch] = useState(""); const [status, setStatus] = useState("all"); const [payment, setPayment] = useState("all");
  const { data: orders = [], isLoading } = useQuery({ queryKey: ["admin-orders"], queryFn: async () => { const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false }); if (error) throw error; return data as Order[]; } });
  const filtered = orders.filter((order) => `${order.order_number} ${order.full_name} ${order.email}`.toLowerCase().includes(search.toLowerCase()) && (status === "all" || order.order_status === status) && (payment === "all" || order.payment_status === payment));
  return <div className="mx-auto max-w-7xl"><h1 className="text-2xl">Orders & payments</h1><div className="my-5 grid gap-3 sm:grid-cols-3"><Input placeholder="Search number, name or email" value={search} onChange={(e) => setSearch(e.target.value)} /><Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All order statuses</SelectItem>{Object.entries(ORDER_STATUS).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select><Select value={payment} onValueChange={setPayment}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All payment statuses</SelectItem>{Object.entries(PAYMENT_STATUS).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div>
    <div className="overflow-x-auto border bg-background"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Date</th><th className="p-3">Payment</th><th className="p-3">Status</th><th className="p-3 text-right">Total</th></tr></thead><tbody>{filtered.map((order) => <tr key={order.id} className="border-b last:border-0 hover:bg-accent"><td className="p-3"><Link to="/admin/orders/$id" params={{ id: order.id }} className="underline">{order.order_number}</Link></td><td className="p-3">{order.full_name}<span className="block text-xs text-muted-foreground">{order.email}</span></td><td className="p-3 text-xs">{new Date(order.created_at).toLocaleString()}</td><td className="p-3 text-xs">{PAYMENT_LABEL[order.payment_method]}<span className="block">{PAYMENT_STATUS[order.payment_status]}</span></td><td className="p-3 text-xs">{ORDER_STATUS[order.order_status]}</td><td className="p-3 text-right">{money(order.total)}</td></tr>)}</tbody></table>{!isLoading && !filtered.length ? <p className="p-10 text-center text-sm text-muted-foreground">No matching orders.</p> : null}</div>
  </div>;
}
