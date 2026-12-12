import { useState } from "react";

export function StoreVideo({
  url,
  placement,
  activePlacement,
}: {
  url: string | undefined;
  placement: string | undefined;
  activePlacement: string;
}) {
  const [unavailableUrl, setUnavailableUrl] = useState("");
  if (!url || (placement ?? "home") !== activePlacement) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-8" aria-label="Store video">
      {unavailableUrl === url ? (
        <p role="status" className="border p-4 text-sm text-muted-foreground">
          This video is currently unavailable.
        </p>
      ) : (
        <video
          key={url}
          src={url}
          controls
          playsInline
          preload="metadata"
          className="max-h-[75vh] w-full bg-black"
          aria-label="ANOMIE video"
          onError={() => setUnavailableUrl(url)}
        />
      )}
    </section>
  );
}

export function StoreAudioPlayer({ url }: { url: string | undefined }) {
  const [unavailableUrl, setUnavailableUrl] = useState("");
  if (!url) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-5" aria-label="Store music">
      <p className="mb-2 text-xs uppercase tracking-wider">ANOMIE audio</p>
      {unavailableUrl === url ? (
        <p role="status" className="text-sm text-muted-foreground">
          Audio is currently unavailable.
        </p>
      ) : (
        <audio
          key={url}
          src={url}
          controls
          preload="none"
          className="w-full"
          aria-label="ANOMIE music player"
          onError={() => setUnavailableUrl(url)}
        />
      )}
    </section>
  );
}
