import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { useSettings } from "@/lib/store";

export const Route = createFileRoute("/_store/policies")({ head: () => pageHead("Store Policies — ANOMIE", "Read ANOMIE store policies for orders, payment and shipping."), component: Policies });
function Policies() { const { data: settings } = useSettings(); return <article className="mx-auto max-w-2xl px-4 py-12"><h1 className="text-2xl">Store policies</h1><p className="mt-6 whitespace-pre-wrap text-sm leading-7">{settings?.policies ?? "All sales are final. Payment and shipping are arranged through Instagram after you place your order."}</p></article>; }
