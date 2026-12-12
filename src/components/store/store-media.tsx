import { useEffect, useRef, useState } from "react";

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
  const player = useRef<HTMLAudioElement>(null);
  const [unavailableUrl, setUnavailableUrl] = useState("");
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  useEffect(() => {
    setAutoplayBlocked(false);
    const audio = player.current;
    if (!url || !audio) return;

    let active = true;
    audio.play().then(
      () => {
        if (active) setAutoplayBlocked(false);
      },
      (error: unknown) => {
        if (
          active &&
          typeof error === "object" &&
          error !== null &&
          "name" in error &&
          error.name === "NotAllowedError"
        ) {
          setAutoplayBlocked(true);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [url]);

  if (!url) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-5" aria-label="Store music">
      <p className="mb-2 text-xs uppercase tracking-wider">ANOMIE audio</p>
      {autoplayBlocked && (
        <p role="status" className="mb-2 text-xs text-muted-foreground">
          Your browser blocked automatic audio. Press play to start the music.
        </p>
      )}
      {unavailableUrl === url ? (
        <p role="status" className="text-sm text-muted-foreground">
          Audio is currently unavailable.
        </p>
      ) : (
        <audio
          ref={player}
          key={url}
          src={url}
          controls
          autoPlay
          preload="auto"
          className="w-full"
          aria-label="ANOMIE music player"
          onError={() => setUnavailableUrl(url)}
          onPlay={() => setAutoplayBlocked(false)}
        />
      )}
    </section>
  );
}
