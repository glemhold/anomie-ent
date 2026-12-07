import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { useSettings } from "@/lib/store";

export const Route = createFileRoute("/_store/about")({ head: () => pageHead("About — ANOMIE", "Learn about ANOMIE, an independent streetwear brand."), component: About });
function About() { const { data: settings } = useSettings(); return <article className="mx-auto max-w-2xl px-4 py-12"><h1 className="text-2xl">About ANOMIE</h1><p className="mt-6 whitespace-pre-wrap text-sm leading-7">{settings?.about ?? "ANOMIE is an independent streetwear brand."}</p></article>; }
