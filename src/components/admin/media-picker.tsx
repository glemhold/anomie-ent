import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { mediaKind, uploadMedia } from "@/lib/store";
import { toast } from "sonner";

export function MediaPicker({ onSelect, label = "Choose image" }: { onSelect: (url: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();
  const { data: media = [], refetch } = useQuery({
    queryKey: ["admin-media"],
    queryFn: async () => {
      const { data, error } = await supabase.from("media_assets").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: open,
  });
  const filtered = media.filter((item) => mediaKind(item.path, item.folder) === "image" && `${item.name} ${item.folder}`.toLowerCase().includes(search.toLowerCase()));

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      await uploadMedia(file, "products");
      await Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: ["admin-media"] })]);
      toast.success("Image added to the media library");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button type="button" variant="outline">{label}</Button></DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle>Media library</DialogTitle><DialogDescription>Reuse an uploaded image or add a new one.</DialogDescription></DialogHeader>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input placeholder="Search images" value={search} onChange={(event) => setSearch(event.target.value)} />
          <Input type="file" accept="image/*" disabled={uploading} onChange={(event) => void upload(event.target.files?.[0])} />
        </div>
        <div className="grid max-h-[55vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
          {filtered.map((item) => (
            <Button key={item.id} type="button" variant="outline" aria-label={item.name} className="h-auto flex-col items-stretch whitespace-normal p-2 text-left" onClick={() => { onSelect(item.url); setOpen(false); }}>
              <img src={item.url} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              <span className="mt-2 block truncate text-xs">{item.name}</span>
            </Button>
          ))}
        </div>
        {!filtered.length ? <p className="text-sm text-muted-foreground">No matching images.</p> : null}
      </DialogContent>
    </Dialog>
  );
}
