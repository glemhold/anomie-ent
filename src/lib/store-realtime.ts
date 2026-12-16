
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const STOREFRONT_TABLES = [
  "site_settings",
  "products",
  "product_images",
  "product_variants",
  "collections",
  "product_collections",
] as const;

export function StorefrontRealtimeSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refreshStorefront = () => {
      void queryClient.invalidateQueries({
        queryKey: ["settings"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["public-products"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["public-collections"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["product"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["collection-products"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["shop-collection-links"],
      });
    };

    // Give every effect instance a unique channel.
    // This prevents callbacks being added to an already-subscribed channel.
    const channelName = `storefront-live-sync-${crypto.randomUUID()}`;

    const channel = supabase.channel(channelName);

    for (const table of STOREFRONT_TABLES) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
        },
        refreshStorefront
      );
    }

    channel.subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return null;
}
