import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "./field";
import { MediaPicker } from "./media-picker";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { slugify, sortedImages, type ProductFull, type Collection } from "@/lib/store";

type DraftVariant = { id: string; size: string; color: string; stock: number };
type DraftImage = { id: string; url: string; label: string; is_primary: boolean; position: number };

export function ProductEditor({ product, collections, memberships, onSaved }: { product: ProductFull | null; collections: Collection[]; memberships: string[]; onSaved: () => void }) {
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(String(product?.price ?? ""));
  const [salePrice, setSalePrice] = useState(product?.sale_price == null ? "" : String(product.sale_price));
  const [published, setPublished] = useState(product?.published ?? false);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [soldOut, setSoldOut] = useState(product?.sold_out ?? false);
  const [tags, setTags] = useState(product?.tags.join(", ") ?? "");
  const [start, setStart] = useState(product?.available_from?.slice(0, 16) ?? "");
  const [end, setEnd] = useState(product?.available_until?.slice(0, 16) ?? "");
  const [variants, setVariants] = useState<DraftVariant[]>(product?.product_variants.map(v => ({ ...v })) ?? [{ id: crypto.randomUUID(), size: "", color: "", stock: 0 }]);
  const [images, setImages] = useState<DraftImage[]>(product ? sortedImages(product.product_images) : []);
  const [selectedCollections, setSelectedCollections] = useState(memberships);
  const [saving, setSaving] = useState(false);

  function moveImage(index: number, direction: number) {
    const next = [...images]; const target = index + direction;
    const source = next[index]; const destination = next[target];
    if (!source || !destination) return;
    next[index] = destination; next[target] = source;
    setImages(next);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !variants.length) { toast.error("Enter a product name and at least one variation"); return; }
    if (new Set(variants.map(v => `${v.size.trim()}|${v.color.trim()}`)).size !== variants.length) { toast.error("Each size and color combination must be unique"); return; }
    if (start && end && new Date(start) >= new Date(end)) { toast.error("The end date must follow the start date"); return; }
    const primary = images.findIndex(image => image.is_primary);
    setSaving(true);
    try {
      const id = product?.id ?? crypto.randomUUID();
      const payload = { id, name: name.trim(), slug: slugify(slug || name), description, price: Number(price), sale_price: salePrice === "" ? null : Number(salePrice), published, featured, sold_out: soldOut, tags: tags.split(",").map(tag => tag.trim()).filter(Boolean), available_from: start ? new Date(start).toISOString() : null, available_until: end ? new Date(end).toISOString() : null };
      const result = await supabase.from("products").upsert(payload); if (result.error) throw result.error;
      const variantsResult = await supabase.from("product_variants").upsert(variants.map(v => ({ ...v, size: v.size.trim(), color: v.color.trim(), product_id: id }))); if (variantsResult.error) throw variantsResult.error;
      const removedVariants = product?.product_variants.filter(v => !variants.some(next => next.id === v.id)).map(v => v.id) ?? [];
      if (removedVariants.length) { const result = await supabase.from("product_variants").delete().in("id", removedVariants); if (result.error) throw result.error; }
      if (images.length) { const result = await supabase.from("product_images").upsert(images.map((image, index) => ({ ...image, product_id: id, position: index, is_primary: index === (primary < 0 ? 0 : primary) }))); if (result.error) throw result.error; }
      const removedImages = product?.product_images.filter(image => !images.some(next => next.id === image.id)).map(image => image.id) ?? [];
      if (removedImages.length) { const result = await supabase.from("product_images").delete().in("id", removedImages); if (result.error) throw result.error; }
      const clear = await supabase.from("product_collections").delete().eq("product_id", id); if (clear.error) throw clear.error;
      if (selectedCollections.length) { const result = await supabase.from("product_collections").insert(selectedCollections.map(collection_id => ({ product_id: id, collection_id }))); if (result.error) throw result.error; }
      toast.success("Product saved"); onSaved();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save the product"); }
    finally { setSaving(false); }
  }

  return <form onSubmit={save} className="space-y-6">
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Name"><Input required value={name} onChange={event => setName(event.target.value)} /></Field><Field label="URL name"><Input value={slug} placeholder={slugify(name)} onChange={event => setSlug(event.target.value)} /></Field></div>
    <Field label="Description"><Textarea rows={4} value={description} onChange={event => setDescription(event.target.value)} /></Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Price (USD)"><Input required type="number" min="0" step="0.01" value={price} onChange={event => setPrice(event.target.value)} /></Field><Field label="Sale price (optional)"><Input type="number" min="0" step="0.01" value={salePrice} onChange={event => setSalePrice(event.target.value)} /></Field></div>
    <div className="flex flex-wrap gap-5 text-sm">{[["Published", published, setPublished], ["Featured", featured, setFeatured], ["Sold out", soldOut, setSoldOut]] .map(([label, value, setter]) => <label key={String(label)} className="flex items-center gap-2"><input type="checkbox" checked={Boolean(value)} onChange={event => (setter as (v: boolean) => void)(event.target.checked)} />{String(label)}</label>)}</div>
    <Field label="Tags (comma separated)"><Input value={tags} onChange={event => setTags(event.target.value)} /></Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Available from"><Input type="datetime-local" value={start} onChange={event => setStart(event.target.value)} /></Field><Field label="Available until"><Input type="datetime-local" value={end} onChange={event => setEnd(event.target.value)} /></Field></div>
    <section className="border-t pt-5"><h3 className="mb-3">Variations & inventory</h3><div className="space-y-3">{variants.map((variant, index) => <div key={variant.id} className="grid grid-cols-[1fr_1fr_80px_36px] gap-2"><Input aria-label={`Variation ${index + 1} size`} placeholder="Size" value={variant.size} onChange={event => setVariants(current => current.map(v => v.id === variant.id ? { ...v, size: event.target.value } : v))} /><Input aria-label={`Variation ${index + 1} color`} placeholder="Color" value={variant.color} onChange={event => setVariants(current => current.map(v => v.id === variant.id ? { ...v, color: event.target.value } : v))} /><Input aria-label={`Variation ${index + 1} stock`} type="number" min="0" step="1" value={variant.stock} onChange={event => setVariants(current => current.map(v => v.id === variant.id ? { ...v, stock: Math.max(0, Number(event.target.value)) } : v))} /><Button type="button" variant="ghost" size="icon" aria-label="Remove variation" onClick={() => setVariants(current => current.filter(v => v.id !== variant.id))}><Trash2 /></Button></div>)}</div><Button className="mt-3" type="button" variant="outline" onClick={() => setVariants(current => [...current, { id: crypto.randomUUID(), size: "", color: "", stock: 0 }])}><Plus />Add variation</Button></section>
    <section className="border-t pt-5"><h3 className="mb-3">Images & mockups</h3><p className="mb-3 text-xs text-muted-foreground">Upload mockups, front/back views or model photos through the media library. Choose the primary image shown in your catalog.</p><div className="space-y-3">{images.map((image, index) => <div key={image.id} className="flex flex-wrap items-center gap-2 border p-2"><img src={image.url} alt={image.label} className="h-16 w-16 object-contain" /><Input className="min-w-24 flex-1" value={image.label} aria-label="Image view label" onChange={event => setImages(current => current.map(i => i.id === image.id ? { ...i, label: event.target.value } : i))} /><label className="flex items-center gap-1 text-xs"><input type="radio" name="primary" checked={image.is_primary} onChange={() => setImages(current => current.map(i => ({ ...i, is_primary: i.id === image.id })))} />Primary</label><Button type="button" variant="ghost" size="icon" aria-label="Move image up" disabled={index === 0} onClick={() => moveImage(index, -1)}><ArrowUp /></Button><Button type="button" variant="ghost" size="icon" aria-label="Move image down" disabled={index === images.length - 1} onClick={() => moveImage(index, 1)}><ArrowDown /></Button><Button type="button" variant="ghost" size="icon" aria-label="Remove image" onClick={() => setImages(current => current.filter(i => i.id !== image.id))}><Trash2 /></Button></div>)}</div><div className="mt-3"><MediaPicker label="Add from media library" onSelect={url => setImages(current => [...current, { id: crypto.randomUUID(), url, label: "front", is_primary: current.length === 0, position: current.length }])} /></div></section>
    <section className="border-t pt-5"><h3 className="mb-3">Collections</h3><div className="flex flex-wrap gap-4 text-sm">{collections.map(collection => <label key={collection.id} className="flex items-center gap-2"><input type="checkbox" checked={selectedCollections.includes(collection.id)} onChange={event => setSelectedCollections(current => event.target.checked ? [...current, collection.id] : current.filter(id => id !== collection.id))} />{collection.name}</label>)}</div></section>
    <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving…" : "Save product"}</Button>
  </form>;
}
