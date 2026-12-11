import { useEffect, useRef, useState } from 'react';
import { createFileRoute, Link, useBlocker } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Monitor, Smartphone, Check, Image, LayoutGrid, Type, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/admin/field';
import { MediaPicker } from '@/components/admin/media-picker';
import { Homepage } from '@/components/store/homepage';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/seo';
import { useSettings, usePublicProducts } from '@/lib/store';
import { storeDesign } from '@/lib/store-design';

const fields = [['about', 'About page'], ['policies', 'Store policies'], ['contact_email', 'Contact email'], ['contact_phone', 'Contact phone'], ['instagram_handle', 'Instagram handle'], ['instagram_url', 'Instagram link'], ['tiktok_url', 'TikTok link'], ['twitter_url', 'X / Twitter link']] as const;
export const Route = createFileRoute('/_authenticated/admin/content')({ head: () => pageHead('Store Editor — ANOMIE Admin', 'Design your storefront, edit the homepage banner, and preview changes before saving.'), component: Content });
function Content() {
  const { data: settings } = useSettings();
  const { data: products } = usePublicProducts();
  const client = useQueryClient();
  const [form, setForm] = useState<Record<string, string>>({});
  const [baseline, setBaseline] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [section, setSection] = useState<'banner' | 'products' | 'text' | 'settings'>('banner');
  const [mobile, setMobile] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);
  const draftDirty = useRef(false);
  draftDirty.current = dirty;
  useEffect(() => { if (settings && !draftDirty.current) { setForm(settings); setBaseline(settings); } }, [settings]);
  const blocker = useBlocker({ shouldBlockFn: () => dirty, enableBeforeUnload: dirty, withResolver: true });
  const design = storeDesign(form);
  const update = (key: string, value: string) => setForm(current => ({ ...current, [key]: value }));
  async function save(event: React.FormEvent) {
    event.preventDefault();
    for (const key of ['instagram_url', 'tiktok_url', 'twitter_url']) if (form[key] && !/^https:\/\//.test(form[key] ?? '')) { toast.error('Social links must start with https://'); return; }
    setSaving(true);
    try {
      const result = await supabase.from('site_settings').upsert(Object.entries(form).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() })));
      if (result.error) throw result.error;
      setBaseline(form); await client.invalidateQueries({ queryKey: ['settings'] }); toast.success('Store design saved');
    } catch (error) { toast.error(error instanceof Error ? error.message : typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string' ? error.message : 'Could not save store design'); }
    finally { setSaving(false); }
  }
  return <form onSubmit={save} className="mx-auto max-w-[1600px]">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-4"><div><p className="text-[10px] uppercase tracking-widest text-muted-foreground">Online store / Customize</p><h1 className="mt-1 text-2xl">Store editor</h1><p className="mt-1 text-xs text-muted-foreground">Preview changes here. Save to update your storefront.</p></div><div className="flex items-center gap-2"><span role="status" className="mr-2 text-xs text-muted-foreground">{dirty ? 'Unsaved changes' : 'All changes saved'}</span><Button type="button" variant="outline" disabled={!dirty || saving} onClick={() => setForm(baseline)}>Discard</Button><Button type="submit" disabled={saving || !settings || !dirty}><Check />{saving ? 'Saving…' : 'Save changes'}</Button></div></div>
    <div className="grid items-start gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="border bg-background"><div className="border-b p-4"><h2 className="text-sm">Homepage sections</h2><div className="mt-3 grid grid-cols-2 gap-2">{([['banner', 'Banner', Image], ['products', 'Products', LayoutGrid], ['text', 'Messages', Type], ['settings', 'Site details', Settings]] as const).map(([key, label, Icon]) => <Button key={key} type="button" variant={section === key ? 'default' : 'outline'} size="sm" onClick={() => setSection(key)}><Icon />{label}</Button>)}</div></div>
        <div className="space-y-5 p-4">
          {section === 'banner' && <><h3 className="text-sm">Homepage banner</h3><label className="flex gap-2 text-sm"><input type="checkbox" checked={design.showBanner} onChange={e => update('show_banner', String(e.target.checked))} />Show banner</label><MediaPicker label="Change banner image" onSelect={url => update('hero_image', url)} /><Button type="button" variant="link" className="px-0" onClick={() => update('hero_image', '')}>Use deer image</Button><Field label="Banner height" hint={`${design.bannerHeight}px`}><Input aria-label="Banner height" type="range" min="300" max="900" step="20" value={design.bannerHeight} onChange={e => update('banner_height', e.target.value)} /></Field><Field label="Image display"><select className="w-full border bg-background p-2" value={design.bannerFit} onChange={e => update('banner_fit', e.target.value)}><option value="contain">Show whole image</option><option value="cover">Fill banner (crop edges)</option></select></Field></>}
          {section === 'products' && <><h3 className="text-sm">Product grid</h3><label className="flex gap-2 text-sm"><input type="checkbox" checked={design.showProducts} onChange={e => update('show_products', String(e.target.checked))} />Show products</label><Field label="Homepage product heading"><Input value={form['home_heading'] ?? ''} onChange={e => update('home_heading', e.target.value)} /></Field><Field label="Desktop columns"><select className="w-full border bg-background p-2" value={design.columns} onChange={e => update('product_columns', e.target.value)}><option value="2">2 columns</option><option value="3">3 columns</option><option value="4">4 columns · catalog style</option></select></Field><p className="text-xs leading-5 text-muted-foreground">Two columns on phones. Upload mockups and model photos in Products to create a product-led catalog like Bevyi.</p><Button asChild variant="outline" className="w-full"><Link to="/admin/products">Manage products & descriptions</Link></Button><Button asChild variant="outline" className="w-full"><Link to="/admin/media">Manage mockups & images</Link></Button></>}
          {section === 'text' && <><h3 className="text-sm">Store messages</h3><Field label="Announcement"><Input value={form['announcement'] ?? ''} onChange={e => update('announcement', e.target.value)} /></Field><Field label="Promotional message"><Input value={form['promo'] ?? ''} onChange={e => update('promo', e.target.value)} /></Field><p className="text-xs text-muted-foreground">Leave a message blank to hide its bar.</p></>}
          {section === 'settings' && <><h3 className="text-sm">Pages & contact details</h3>{fields.map(([key, label]) => <Field key={key} label={label}>{key === 'about' || key === 'policies' ? <Textarea rows={5} value={form[key] ?? ''} onChange={e => update(key, e.target.value)} /> : <Input value={form[key] ?? ''} onChange={e => update(key, e.target.value)} />}</Field>)}</>}
        </div>
      </aside>
      <section className="min-w-0 border bg-muted/40"><div className="flex items-center justify-between gap-2 border-b bg-background p-3"><p className="text-xs">Homepage preview <span className="text-muted-foreground">· {dirty ? 'unsaved preview' : 'saved design'}</span></p><div className="flex gap-1"><Button type="button" size="icon" variant={mobile ? 'ghost' : 'secondary'} aria-label="Desktop preview" aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor /></Button><Button type="button" size="icon" variant={mobile ? 'secondary' : 'ghost'} aria-label="Phone preview" aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone /></Button></div></div><div className="max-h-[1100px] overflow-auto p-3 sm:p-5"><div className="mx-auto bg-background shadow-sm" style={{ maxWidth: mobile ? 390 : undefined }} data-testid="store-preview">{form['announcement'] && <div className="bg-primary p-2 text-center text-[10px] text-primary-foreground">{form['announcement']}</div>}<div className="border-b p-5 text-center font-[family-name:var(--font-display)] text-3xl">@anomie_ent</div><Homepage settings={form} products={products ?? []} editing onSelect={setSection} /><div className="border-t p-6 text-center text-xs text-muted-foreground">© ANOMIE</div></div></div></section>
    </div>
    <Dialog open={blocker.status === 'blocked'} onOpenChange={open => { if (!open && blocker.status === 'blocked') blocker.reset(); }}><DialogContent><DialogHeader><DialogTitle>Leave without saving?</DialogTitle><DialogDescription>Your design changes have not been saved. Stay to save them or discard them and leave.</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => { if (blocker.status === 'blocked') blocker.reset(); }}>Keep editing</Button><Button type="button" onClick={() => { if (blocker.status === 'blocked') blocker.proceed(); }}>Discard and leave</Button></div></DialogContent></Dialog>
  </form>;
}
