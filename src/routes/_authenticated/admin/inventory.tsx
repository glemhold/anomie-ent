import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/inventory")({ head: () => pageHead("Inventory — ANOMIE Admin", "Track and update inventory by product, size and color."), component: Inventory });
function Inventory() {
  const [search, setSearch] = useState(""); const [filter, setFilter] = useState("all");
  const { data = [] } = useQuery({ queryKey: ["admin-inventory"], queryFn: async () => { const result = await supabase.from("product_variants").select("*, products(name)").order("size"); if (result.error) throw result.error; return result.data; } });
  const filtered = data.filter(v => `${v.products?.name} ${v.size} ${v.color}`.toLowerCase().includes(search.toLowerCase()) && (filter === "all" || (filter === "low" ? v.stock > 0 && v.stock <= 3 : v.stock === 0)));
  return <div className="mx-auto max-w-6xl"><h1 className="text-2xl">Inventory</h1><div className="my-5 flex flex-col gap-3 sm:flex-row"><Input className="max-w-sm" placeholder="Search product, size or color" value={search} onChange={e => setSearch(e.target.value)} /><Select value={filter} onValueChange={setFilter}><SelectTrigger className="sm:w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All stock</SelectItem><SelectItem value="low">Low stock (1–3)</SelectItem><SelectItem value="out">Sold out</SelectItem></SelectContent></Select></div><div className="overflow-x-auto border bg-background"><table className="w-full min-w-[500px] text-left text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="p-3">Product</th><th className="p-3">Size</th><th className="p-3">Color</th><th className="p-3">Stock</th></tr></thead><tbody>{filtered.map(v => <StockRow key={v.id} id={v.id} stock={v.stock} name={v.products?.name ?? "Deleted product"} size={v.size} color={v.color} />)}</tbody></table>{!filtered.length ? <p className="p-10 text-center text-sm text-muted-foreground">No matching variations.</p> : null}</div></div>;
}
function StockRow({ id, stock, name, size, color }: { id: string; stock: number; name: string; size: string; color: string }) {
  const [value, setValue] = useState(stock); const [saving, setSaving] = useState(false); const client = useQueryClient();
  async function save() { setSaving(true); const { error } = await supabase.from("product_variants").update({ stock: value }).eq("id", id); setSaving(false); if (error) toast.error(error.message); else { toast.success("Stock updated"); await client.invalidateQueries(); } }
  return <tr className="border-b"><td className="p-3">{name}</td><td className="p-3">{size || "—"}</td><td className="p-3">{color || "—"}</td><td className="p-3"><div className="flex items-center gap-2"><Input aria-label={`Stock for ${name} ${size} ${color}`} className="w-20" type="number" min="0" step="1" value={value} onChange={e => setValue(Math.max(0, Math.trunc(Number(e.target.value))))} /><Button size="icon" variant="outline" aria-label={`Save stock for ${name} ${size} ${color}`} disabled={saving || value === stock} onClick={save}><Save /></Button>{stock <= 3 ? <span className="text-xs text-sale">{stock === 0 ? "Sold out" : "Low"}</span> : null}</div></td></tr>;
}
