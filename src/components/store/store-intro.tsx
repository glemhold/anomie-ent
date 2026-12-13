
import { useEffect, useRef, useState } from "react";

type StoreIntroProps = {
  url?: string;
  enabled?: string;
  playMode?: string;
};

export function StoreIntro({
  url,
  enabled,
  playMode = "once_per_session",
}: StoreIntroProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(true);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (enabled !== "true" || !url) {
      setVisible(false);
      return;
    }

    if (
      playMode === "once_per_session" &&
      sessionStorage.getItem("anomie_intro_seen") === "true"
    ) {
      setVisible(false);
      return;
    }

    setVisible(true);
  }, [enabled, url, playMode]);

  useEffect(() => {
    if (!visible || !videoRef.current) return;

    const video = videoRef.current;
    video.muted = true;

    video.play().then(
      () => setAutoplayBlocked(false),
      () => setAutoplayBlocked(true),
    );
  }, [visible, url]);

  function finishIntro() {
    if (playMode === "once_per_session") {
      sessionStorage.setItem("anomie_intro_seen", "true");
    }

    setVisible(false);
  }

  async function startVideo() {
    const video = videoRef.current;
    if (!video) return;

    try {
      await video.play();
      setAutoplayBlocked(false);
    } catch {
      setAutoplayBlocked(true);
    }
  }

  function toggleSound() {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    setMuted(video.muted);
  }

  if (!visible || !url) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex h-dvh w-screen items-center justify-center bg-black">
      {!failed ? (
        <video
          ref={videoRef}
          src={url}
          autoPlay
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover"
          onEnded={finishIntro}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="px-6 text-center text-white">
          <p className="text-lg tracking-widest">ANOMIE</p>
          <p className="mt-2 text-sm text-white/60">
            Intro video unavailable.
          </p>
        </div>
      )}

      <div className="absolute bottom-8 right-6 z-10 flex items-center gap-3">
        {autoplayBlocked && !failed && (
          <button
            type="button"
            onClick={() => void startVideo()}
            className="border border-white/60 px-4 py-2 text-xs uppercase tracking-widest text-white"
          >
            Play intro
          </button>
        )}

        {!failed && (
          <button
            type="button"
            onClick={toggleSound}
            className="border border-white/60 px-4 py-2 text-xs uppercase tracking-widest text-white"
          >
            {muted ? "Sound on" : "Mute"}
          </button>
        )}

        <button
          type="button"
          onClick={finishIntro}
          className="border border-white/60 px-4 py-2 text-xs uppercase tracking-widest text-white"
        >
          Skip intro
        </button>
      </div>
    </div>
  );
}
