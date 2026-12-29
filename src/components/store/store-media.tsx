
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";

type RadioTrack = {
  title: string;
  artist: string;
  url: string;
};

const RADIO_PAUSED_KEY = "anomie-radio-user-paused";

function getSavedPausePreference() {
  if (typeof window === "undefined") return false;

  try {
    return window.sessionStorage.getItem(RADIO_PAUSED_KEY) === "true";
  } catch {
    return false;
  }
}

function savePausePreference(paused: boolean) {
  if (typeof window === "undefined") return;

  try {
    if (paused) {
      window.sessionStorage.setItem(RADIO_PAUSED_KEY, "true");
    } else {
      window.sessionStorage.removeItem(RADIO_PAUSED_KEY);
    }
  } catch {
    // Playback should still work if browser storage is unavailable.
  }
}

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

export function StoreAudioPlayer({
  url,
  playlistJson,
}: {
  url: string | undefined;
  playlistJson?: string;
}) {
  const pathname = useLocation({
    select: (location) => location.pathname,
  });

  const { open: isCartOpen } = useCart();

  const isCheckout =
    pathname.replace(/\/+$/, "") === "/checkout";

  const hidePlayer = isCheckout || isCartOpen;

  const player = useRef<HTMLAudioElement>(null);

  const tracks = useMemo<RadioTrack[]>(() => {
    if (playlistJson) {
      try {
        const parsed = JSON.parse(playlistJson);

        if (Array.isArray(parsed)) {
          const validTracks = parsed.filter(
            (track): track is RadioTrack =>
              typeof track?.title === "string" &&
              typeof track?.artist === "string" &&
              typeof track?.url === "string" &&
              track.url.startsWith("https://"),
          );

          if (validTracks.length > 0) return validTracks;
        }
      } catch {
        // Fall back to the original audio URL.
      }
    }

    return url
      ? [{ title: "ANOMIE RADIO", artist: "ANOMIE_ENT", url }]
      : [];
  }, [playlistJson, url]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [userPaused, setUserPaused] = useState(getSavedPausePreference);

  const currentTrack = tracks[currentIndex] ?? tracks[0];

  useEffect(() => {
    setCurrentIndex(0);
    setUnavailable(false);
  }, [playlistJson, url]);

  // Keep one audio element alive instead of recreating it for every song.
  // This can make automatic track transitions more reliable in mobile browsers.
  useEffect(() => {
    const audio = player.current;

    if (!audio || !currentTrack) return;

    if (audio.src !== currentTrack.url) {
      audio.src = currentTrack.url;
      audio.load();
    }

    if (unavailable || userPaused) {
      return;
    }

    let active = true;

    audio.play().then(
      () => {
        if (active) {
          setIsPlaying(true);
          setAutoplayBlocked(false);
        }
      },
      () => {
        if (active) {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [currentTrack?.url, unavailable, userPaused]);

  if (!currentTrack) return null;

  const playTrack = async () => {
    const audio = player.current;
    if (!audio) return;

    savePausePreference(false);
    setUserPaused(false);

    try {
      await audio.play();
      setIsPlaying(true);
      setAutoplayBlocked(false);
    } catch {
      setIsPlaying(false);
      setAutoplayBlocked(true);
    }
  };

  const togglePlayback = async () => {
    const audio = player.current;
    if (!audio) return;

    if (audio.paused) {
      await playTrack();
    } else {
      // Only a deliberate Pause click saves the paused preference.
      savePausePreference(true);
      setUserPaused(true);
      audio.pause();
      setIsPlaying(false);
      setAutoplayBlocked(false);
    }
  };

  const nextTrack = () => {
    if (tracks.length <= 1) return;

    setUnavailable(false);
    setCurrentIndex((index) => (index + 1) % tracks.length);
  };

  const previousTrack = () => {
    if (tracks.length <= 1) return;

    setUnavailable(false);
    setCurrentIndex(
      (index) => (index - 1 + tracks.length) % tracks.length,
    );
  };

  const handleEnded = () => {
    if (tracks.length > 1) {
      nextTrack();
    } else {
      setIsPlaying(false);
    }
  };

  return (
    <>
      <audio
        ref={player}
        src={currentTrack.url}
        preload="auto"
        onEnded={handleEnded}
        onPlay={() => {
          setIsPlaying(true);
          setAutoplayBlocked(false);
        }}
        onPause={() => setIsPlaying(false)}
        onError={() => {
          setUnavailable(true);
          setIsPlaying(false);
        }}
      />

      {!hidePlayer && (
        <div
          className="fixed bottom-4 right-4 z-[100] w-[min(340px,calc(100vw-32px))] border border-white/15 bg-black text-white shadow-2xl"
          aria-label="ANOMIE RADIO player"
        >
          <div className="flex items-center gap-3 p-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-white/20 text-lg">
              ♫
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">
                ANOMIE_ENT RADIO
              </p>
              <p className="truncate text-sm font-semibold">
                {unavailable ? "Track unavailable" : currentTrack.title}
              </p>
              <p className="truncate text-xs text-white/55">
                {currentTrack.artist}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={previousTrack}
                disabled={tracks.length <= 1}
                className="p-2 text-lg disabled:opacity-30"
                aria-label="Previous track"
              >
                ‹
              </button>

              <button
                type="button"
                onClick={togglePlayback}
                className="flex h-10 w-10 items-center justify-center border border-white/40 text-lg"
                aria-label={isPlaying ? "Pause radio" : "Play radio"}
              >
                {isPlaying ? "Ⅱ" : "▶"}
              </button>

              <button
                type="button"
                onClick={nextTrack}
                disabled={tracks.length <= 1}
                className="p-2 text-lg disabled:opacity-30"
                aria-label="Next track"
              >
                ›
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-white/45">
              {userPaused
                ? "Radio paused"
                : autoplayBlocked
                  ? "Press play to start listening"
                  : unavailable
                    ? "Audio unavailable"
                    : isPlaying
                      ? "Now playing"
                      : "Ready to play"}
            </p>
            <p className="text-[10px] tabular-nums text-white/45">
              {currentIndex + 1} / {tracks.length}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
