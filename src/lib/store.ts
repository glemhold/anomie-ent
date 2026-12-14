

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { settingsFromRows } from "@/lib/store-settings";

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type Product = Tables<"products">;
export type Variant = Tables<"product_variants">;
export type ProductImage = Tables<"product_images">;
export type ProductStyleAsset = Tables<"product_style_assets">;
export type Collection = Tables<"collections">;
export type Order = Tables<"orders">;
export type OrderItem = Tables<"order_items">;
export type Discount = Tables<"discounts">;

export type ProductFull = Product & {
  product_images: ProductImage[];
  product_variants: Variant[];
  product_style_assets: ProductStyleAsset[];
};

export const PRODUCT_SELECT =
  "*, product_images(*), product_variants(*), product_style_assets(*)";

export const money = (n: number | string | null | undefined) =>
  `$${Number(n ?? 0).toFixed(2)} USD`;

export const effectivePrice = (
  p: Pick<Product, "price" | "sale_price">
) => Number(p.sale_price ?? p.price);

export const sortedImages = (imgs: ProductImage[]) =>
  [...imgs].sort(
    (a, b) =>
      Number(b.is_primary) - Number(a.is_primary) ||
      a.position - b.position
  );

export const sortedStyleAssets = (assets: ProductStyleAsset[]) =>
  [...(assets ?? [])].sort(
    (a, b) => a.created_at.localeCompare(b.created_at)
  );

export function mediaKind(
  path: string,
  folder?: string
): "image" | "video" | "audio" | "other" {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";

  if (folder === "store-audio") return "audio";
  if (folder === "store-video") return "video";

  if (
    ["jpg", "jpeg", "png", "gif", "webp", "avif", "svg"].includes(
      extension
    )
  ) {
    return "image";
  }

  if (["mp4", "webm", "ogv", "mov"].includes(extension)) {
    return "video";
  }

  if (
    ["mp3", "wav", "oga", "ogg", "m4a", "aac", "webm"].includes(
      extension
    )
  ) {
    return "audio";
  }

  return "other";
}

export const isSoldOut = (p: ProductFull) =>
  p.sold_out ||
  (p.product_variants.length > 0 &&
    p.product_variants.every((v) => v.stock <= 0));

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/['"“”‘’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "item";

export const PAYMENT_LABEL: Record<string, string> = {
  cashapp: "Cash App",
  zelle: "Zelle",
};

export const PAYMENT_STATUS: Record<string, string> = {
  awaiting_payment: "Awaiting Payment",
  payment_confirmed: "Payment Confirmed",
  payment_rejected: "Payment Rejected",
  refunded: "Refunded",
};

export const ORDER_STATUS: Record<string, string> = {
  new: "New Order",
  processing: "Processing",
  completed: "Completed",
  cancelled: "Cancelled",
};

/**
 * Shared freshness settings for public storefront data.
 * Always request fresh data when a page mounts, regains focus,
 * or reconnects to the network.
 */
const storefrontQueryFreshness = {
  staleTime: 0,
  refetchOnMount: "always" as const,
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
};

/**
 * Loads the latest published storefront settings.
 * Includes homepage banner, announcement, branding and policies.
 */
export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("key,value");

      if (error) throw error;

      return settingsFromRows(data ?? []) as Record<
        string,
        string
      > &
        Partial<
          Record<
            | "announcement"
            | "promo"
            | "hero_image"
            | "home_heading"
            | "about"
            | "contact_email"
            | "contact_phone"
            | "instagram_url"
            | "instagram_handle"
            | "policies",
            string
          >
        >;
    },
    ...storefrontQueryFreshness,
  });
}

/**
 * Loads published products and their related images,
 * variants, and enabled Style assets.
 */
export function usePublicProducts() {
  return useQuery({
    queryKey: ["public-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("published", true)
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data ?? []) as ProductFull[];
    },
    ...storefrontQueryFreshness,
  });
}

/**
 * Loads the latest published collections.
 */
export function usePublicCollections() {
  return useQuery({
    queryKey: ["public-collections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("collections")
        .select("*")
        .eq("published", true)
        .order("position");

      if (error) throw error;

      return data ?? [];
    },
    ...storefrontQueryFreshness,
  });
}

/**
 * Loads an individual published product by its slug.
 */
export function useProduct(slug: string) {
  return useQuery({
    queryKey: ["product", slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("slug", slug)
        .eq("published", true)
        .maybeSingle();

      if (error) throw error;

      return (data as ProductFull | null) ?? null;
    },
    ...storefrontQueryFreshness,
  });
}

/**
 * Loads published products belonging to a collection.
 */
export function useCollectionProducts(collectionId: string) {
  return useQuery({
    queryKey: ["collection-products", collectionId],
    enabled: Boolean(collectionId),
    queryFn: async () => {
      const links = await supabase
        .from("product_collections")
        .select("product_id,position")
        .eq("collection_id", collectionId)
        .order("position");

      if (links.error) throw links.error;

      if (!links.data.length) {
        return [] as ProductFull[];
      }

      const ids = links.data.map((link) => link.product_id);

      const { data, error } = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .in("id", ids)
        .eq("published", true);

      if (error) throw error;

      const products = (data ?? []) as ProductFull[];

      return ids
        .map((id) => products.find((product) => product.id === id))
        .filter(
          (product): product is ProductFull => Boolean(product)
        );
    },
    ...storefrontQueryFreshness,
  });
}

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

/**
 * Uploads storefront media using the existing private media bucket.
 * Existing storage permissions and upload behavior are preserved.
 */
export async function uploadMedia(
  file: File,
  folder = "general"
) {
  const ext =
    file.name.split(".").pop()?.toLowerCase() || "bin";

  const path = `${folder}/${crypto.randomUUID()}.${ext}`;

  const up = await supabase.storage
    .from("media")
    .upload(path, file, {
      contentType: file.type,
    });

  if (up.error) throw up.error;

  const signed = await supabase.storage
    .from("media")
    .createSignedUrl(path, TEN_YEARS);

  if (signed.error) throw signed.error;

  const { data, error } = await supabase
    .from("media_assets")
    .insert({
      name: file.name,
      path,
      url: signed.data.signedUrl,
      folder,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}
