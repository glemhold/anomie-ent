import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/admin/field";
import { MediaPicker } from "@/components/admin/media-picker";
import deer from "@/assets/anomie-deer-banner.jpeg.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { useSettings } from "@/lib/store";

const fields = [ ["announcement", "Announcement"], ["promo", "Promotional message"], ["home_heading", "Homepage product heading"], ["about", "About page"], ["policies", "Store policies"], ["contact_email", "Contact email"], ["contact_phone", "Contact phone"], ["instagram_handle", "Instagram handle"], ["instagram_url", "Instagram link"], ["tiktok_url", "TikTok link"], ["twitter_url", "X / Twitter link"] ] as const;
export const Route = createFileRoute("/_authenticated/admin/content")({ head: () => pageHead("Site Content — ANOMIE Admin", "Edit homepage, contact information, policies and social links."), component: Content });
function Content() {
  const { data: settings } = useSettings(); const client = useQueryClient(); const [form, setForm] = useState<Record<string, string>>({}); const [saving, setSaving] = useState(false);
  useEffect(() => { if (settings) setForm(settings); }, [settings]);
  async function save(event: React.FormEvent) { event.preventDefault(); for (const key of ["instagram_url", "tiktok_url", "twitter_url"]) { const value = form[key]; if (value && !/^https:\/\//.test(value)) { toast.error("Social links must start with https://"); return; } } setSaving(true); const result = await supabase.from("site_settings").upsert(Object.entries(form).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }))); setSaving(false); if (result.error) toast.error(result.error.message); else { toast.success("Site content saved"); await client.invalidateQueries({ queryKey: ["settings"] }); } }
  return <div className="mx-auto max-w-3xl"><h1 className="text-2xl">Site content</h1><form onSubmit={save} className="mt-6 space-y-5 border bg-background p-5"><section><h2 className="mb-3">Homepage banner</h2><img src={form["hero_image"] || deer.url} alt="Current homepage banner" className="mb-3 h-56 w-full object-contain" /><div className="flex flex-wrap gap-2"><MediaPicker onSelect={url => setForm(current => ({ ...current, hero_image: url }))} /><Button variant="outline" type="button" onClick={() => setForm(current => ({ ...current, hero_image: "" }))}>Use deer image</Button></div></section>{fields.map(([key, label]) => <Field key={key} label={label}>{key === "about" || key === "policies" ? <Textarea rows={6} value={form[key] ?? ""} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} /> : <Input value={form[key] ?? ""} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} />}</Field>)}<Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving…" : "Save content"}</Button></form></div>;
}
