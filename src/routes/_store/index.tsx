
import { createFileRoute } from "@tanstack/react-router";

import { Homepage } from "@/components/store/homepage";
import { pageHead } from "@/lib/seo";
import { usePublicProducts, useSettings } from "@/lib/store";

export const Route = createFileRoute("/_store/")({
  head: () =>
    pageHead(
      "ANOMIE — Independent Streetwear",
      "Shop the latest ANOMIE streetwear drop and order directly through the store."
    ),
  component: Home,
});

function Home() {
  const { data: settings } = useSettings();
  const {
    data: products,
    isLoading,
    error,
  } = usePublicProducts();

  return (
    <Homepage
      settings={settings ?? {}}
      products={products ?? []}
      loading={isLoading}
      productError={error instanceof Error ? error.message : undefined}
    />
  );
}
