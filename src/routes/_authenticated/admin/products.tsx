import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ProductEditor } from "@/components/admin/product-editor";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { money, sortedImages, PRODUCT_SELECT, type ProductFull } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/admin/products")({ head: () => pageHead("Products — ANOMIE Admin", "Create and manage products, variations, images and pricing."), component: Products });
function Products() {
  const client = useQueryClient(); const [search, setSearch] = useState(""); const [open, setOpen] = useState(false); const [selected, setSelected] = useState<ProductFull | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ["admin-products"], queryFn: async () => {
    const [products, collections, memberships] = await Promise.all([supabase.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false }), supabase.from("collections").select("*").order("position"), supabase.from("product_collections").select("*")]);
    if (products.error) throw products.error; if (collections.error) throw collections.error; if (memberships.error) throw memberships.error;
    return { products: products.data as ProductFull[], collections: collections.data, memberships: memberships.data };
  } });
  async function refresh() { await Promise.all([client.invalidateQueries({ queryKey: ["admin-products"] }), client.invalidateQueries({ queryKey: ["public-products"] }), client.invalidateQueries({ queryKey: ["product"] })]); }
  async function remove(product: ProductFull) { if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) return; const { error } = await supabase.from("products").delete().eq("id", product.id); if (error) toast.error(error.message); else { toast.success("Product deleted"); await refresh(); } }
  async function duplicate(product: ProductFull) {
    try {
      const id = crypto.randomUUID(); const { product_images, product_variants, ...base } = product;
      const result = await supabase.from("products").insert({ ...base, id, name: `${base.name} (copy)`, slug: `${base.slug}-copy-${id.slice(0, 6)}`, published: false, created_at: new Date().toISOString() }); if (result.error) throw result.error;
      if (product_variants.length) { const result = await supabase.from("product_variants").insert(product_variants.map(v => ({ ...v, id: crypto.randomUUID(), product_id: id }))); if (result.error) throw result.error; }
      if (product_images.length) { const result = await supabase.from("product_images").insert(product_images.map(image => ({ ...image, id: crypto.randomUUID(), product_id: id }))); if (result.error) throw result.error; }
      const memberships = data?.memberships.filter(m => m.product_id === product.id) ?? [];
      if (memberships.length) { const result = await supabase.from("product_collections").insert(memberships.map(m => ({ ...m, product_id: id }))); if (result.error) throw result.error; }
      toast.success("Product duplicated as a draft"); await refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not duplicate product"); }
  }
  const filtered = data?.products.filter(p => `${p.name} ${p.tags.join(" ")}`.toLowerCase().includes(search.toLowerCase())) ?? [];
  return <div className="mx-auto max-w-7xl"><div className="flex items-center justify-between"><h1 className="text-2xl">Products</h1><Button onClick={() => { setSelected(null); setOpen(true); }}><Plus />New product</Button></div><Input className="my-5 max-w-sm" placeholder="Search products" value={search} onChange={e => setSearch(e.target.value)} />
    <div className="overflow-x-auto border bg-background"><table className="w-full min-w-[600px] text-left text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="p-3">Product</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Visibility</th><th className="p-3 text-right">Actions</th></tr></thead><tbody>{filtered.map(product => <tr key={product.id} className="border-b"><td className="p-3"><div className="flex items-center gap-3">{sortedImages(product.product_images)[0] ? <img src={sortedImages(product.product_images)[0]?.url} alt="" className="h-12 w-12 object-contain" /> : null}<span>{product.name}</span></div></td><td className="p-3">{money(product.sale_price ?? product.price)}</td><td className="p-3">{product.product_variants.reduce((sum, v) => sum + v.stock, 0)}</td><td className="p-3 text-xs">{product.published ? "Published" : "Draft"}{product.sold_out ? " · Sold out" : ""}</td><td className="p-3"><div className="flex justify-end"><Button variant="ghost" size="icon" title="Edit product" aria-label={`Edit ${product.name}`} onClick={() => { setSelected(product); setOpen(true); }}><Pencil /></Button><Button variant="ghost" size="icon" title="Duplicate product" aria-label={`Duplicate ${product.name}`} onClick={() => void duplicate(product)}><Copy /></Button><Button variant="ghost" size="icon" title="Delete product" aria-label={`Delete ${product.name}`} onClick={() => void remove(product)}><Trash2 /></Button></div></td></tr>)}</tbody></table>{!isLoading && !filtered.length ? <p className="p-12 text-center text-sm text-muted-foreground">No products yet.</p> : null}</div>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>{selected ? "Edit product" : "New product"}</DialogTitle><DialogDescription>Manage product details, images and stock.</DialogDescription></DialogHeader>{open && data ? <ProductEditor key={selected?.id ?? "new"} product={selected} collections={data.collections} memberships={data.memberships.filter(m => m.product_id === selected?.id).map(m => m.collection_id)} onSaved={() => { setOpen(false); void refresh(); }} /> : null}</DialogContent></Dialog>
  </div>;
}
