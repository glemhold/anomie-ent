import { createFileRoute } from "@tanstack/react-router";
import { Instagram, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { useSettings } from "@/lib/store";

export const Route = createFileRoute("/_store/contact")({ head: () => pageHead("Contact — ANOMIE", "Contact ANOMIE through Instagram for payment, shipping and order questions."), component: Contact });
function Contact() { const { data: settings } = useSettings(); return <div className="mx-auto max-w-2xl px-4 py-12"><h1 className="text-2xl">Contact</h1><p className="mt-5 text-sm leading-7 text-muted-foreground">For payment arrangements, shipping and order questions, message ANOMIE on Instagram after placing your order.</p><div className="mt-8 space-y-4 text-sm"><a href={settings?.instagram_url ?? "https://instagram.com/anomie_ent"} target="_blank" rel="noreferrer" className="flex items-center gap-3 underline"><Instagram className="h-4 w-4" />@{settings?.instagram_handle ?? "anomie_ent"}</a>{settings?.contact_email ? <a href={`mailto:${settings.contact_email}`} className="flex items-center gap-3 underline"><Mail className="h-4 w-4" />{settings.contact_email}</a> : null}{settings?.contact_phone ? <a href={`tel:${settings.contact_phone}`} className="flex items-center gap-3 underline"><Phone className="h-4 w-4" />{settings.contact_phone}</a> : null}</div><Button asChild className="mt-8"><a href={settings?.instagram_url ?? "https://instagram.com/anomie_ent"} target="_blank" rel="noreferrer">Open Instagram</a></Button></div>; }
