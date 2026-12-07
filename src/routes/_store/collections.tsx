import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { usePublicCollections } from "@/lib/store";

export const Route = createFileRoute("/_store/collections")({
  head: () => pageHead("Collections — ANOMIE", "Explore ANOMIE streetwear collections and releases."),
  component: Collections,
});

function Collections() {
  const { data: collections = [], isLoading } = usePublicCollections();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-8 text-2xl">Collections</h1>
      {isLoading ? <p className="text-sm">Loading…</p> : collections.length ? <div className="grid gap-6 sm:grid-cols-2">{collections.map((collection) => (
        <Link key={collection.id} to="/collections/$slug" params={{ slug: collection.slug }} className="group border">
          <div className="aspect-[4/3] bg-muted">{collection.cover_url ? <img src={collection.cover_url} alt={collection.name} className="h-full w-full object-cover transition-opacity group-hover:opacity-90" /> : null}</div>
          <div className="p-5"><h2 className="text-lg">{collection.name}</h2>{collection.release_info ? <p className="mt-1 text-xs text-muted-foreground">{collection.release_info}</p> : null}<p className="mt-3 text-sm">{collection.description}</p></div>
        </Link>
      ))}</div> : <p className="border-y py-16 text-center text-sm text-muted-foreground">New collections are coming soon.</p>}
    </div>
  );
}
