import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { useSettings } from "@/lib/store";
import { PoliciesContent } from "@/components/store/info-content";

export const Route = createFileRoute("/_store/policies")({ head: () => pageHead("Store Policies — ANOMIE", "Read ANOMIE store policies for orders, payment and shipping."), component: Policies });
function Policies() { const { data: settings = {} } = useSettings(); return <PoliciesContent settings={settings} />; }
