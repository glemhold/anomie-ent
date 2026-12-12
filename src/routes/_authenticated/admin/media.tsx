import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/admin/field";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { mediaKind, uploadMedia, type Tables } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/admin/media")({ head: () => pageHead("Media Library — ANOMIE Admin", "Upload, organize and reuse brand photography, video and audio."), component: Media });
function Media() {
  const client = useQueryClient(); const [search, setSearch] = useState(""); const [folder, setFolder] = useState("general"); const [uploading, setUploading] = useState(false); const [selected, setSelected] = useState<Tables<"media_assets"> | null>(null); const [name, setName] = useState(""); const [editFolder, setEditFolder] = useState("");
  const { data = [] } = useQuery({ queryKey: ["admin-media"], queryFn: async () => { const result = await supabase.from("media_assets").select("*").order("created_at", { ascending: false }); if (result.error) throw result.error; return result.data; } });
  async function upload(files: FileList | null) { if (!files?.length) return; setUploading(true); try { for (const file of Array.from(files)) { if (!file.type.startsWith("image/")) throw new Error("Choose an image file"); await uploadMedia(file, folder.trim() || "general"); } toast.success("Images uploaded"); await client.invalidateQueries({ queryKey: ["admin-media"] }); } catch (error) { toast.error(error instanceof Error ? error.message : "Upload failed"); } finally { setUploading(false); } }
  async function rename() { if (!selected || !name.trim()) return; const result = await supabase.from("media_assets").update({ name: name.trim(), folder: editFolder.trim() || "general" }).eq("id", selected.id); if (result.error) toast.error(result.error.message); else { setSelected(null); toast.success("Image updated"); await client.invalidateQueries({ queryKey: ["admin-media"] }); } }
  async function remove(asset: Tables<"media_assets">) {
    if (!confirm(`Delete ${asset.name}? This cannot be undone.`)) return;
    try {
      const [images, collections, settings] = await Promise.all([supabase.from("product_images").select("id").eq("url", asset.url), supabase.from("collections").select("id,cover_url,banner_url"), supabase.from("site_settings").select("value")]);
      if (images.error) throw images.error; if (collections.error) throw collections.error; if (settings.error) throw settings.error;
      if (images.data.length || collections.data.some(c => c.cover_url === asset.url || c.banner_url === asset.url) || settings.data.some(s => s.value === asset.url)) { toast.error("This image is in use. Remove it from products or pages before deleting it."); return; }
      const storage = await supabase.storage.from("media").remove([asset.path]); if (storage.error) throw storage.error;
      const result = await supabase.from("media_assets").delete().eq("id", asset.id); if (result.error) throw result.error;
      toast.success("Image deleted"); await client.invalidateQueries({ queryKey: ["admin-media"] });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not delete image"); }
  }
  const filtered = data.filter(asset => `${asset.name} ${asset.folder}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="mx-auto max-w-7xl"><h1 className="text-2xl">Media library</h1><div className="my-5 grid gap-4 border-y py-5 sm:grid-cols-3"><Field label="Search"><Input placeholder="Name or folder" value={search} onChange={e => setSearch(e.target.value)} /></Field><Field label="Upload folder"><Input value={folder} onChange={e => setFolder(e.target.value)} /></Field><Field label={uploading ? "Uploading…" : "Upload images"}><Input type="file" accept="image/*" multiple disabled={uploading} onChange={e => void upload(e.target.files)} /></Field></div><div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{filtered.map(asset => { const kind = mediaKind(asset.path, asset.folder); return <div key={asset.id} className="min-w-0 border bg-background"><div className="flex aspect-square items-center justify-center overflow-hidden bg-muted">{kind === "image" ? <img src={asset.url} alt={asset.name} className="h-full w-full object-cover" /> : kind === "video" ? <video src={asset.url} controls preload="metadata" className="max-h-full max-w-full" aria-label={`Preview ${asset.name}`} /> : kind === "audio" ? <audio src={asset.url} controls preload="none" className="w-full px-2" aria-label={`Preview ${asset.name}`} /> : <span className="text-xs text-muted-foreground">Unsupported preview</span>}</div><div className="p-3"><p className="truncate text-xs" title={asset.name}>{asset.name}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{asset.folder} · {kind}</p><div className="mt-2 flex"><Button variant="ghost" size="icon" aria-label={`Rename ${asset.name}`} onClick={() => { setSelected(asset); setName(asset.name); setEditFolder(asset.folder); }}><Pencil /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${asset.name}`} onClick={() => void remove(asset)}><Trash2 /></Button></div></div></div>; })}</div>{!filtered.length ? <p className="py-10 text-center text-sm text-muted-foreground">No matching media.</p> : null}<Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent><DialogHeader><DialogTitle>Edit media</DialogTitle><DialogDescription>Rename or move this media file to another folder.</DialogDescription></DialogHeader><Field label="Name"><Input value={name} onChange={e => setName(e.target.value)} /></Field><Field label="Folder"><Input value={editFolder} onChange={e => setEditFolder(e.target.value)} /></Field><Button onClick={rename}>Save changes</Button></DialogContent></Dialog></div>;
}
