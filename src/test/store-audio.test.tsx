import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreAudioPlayer } from "@/components/store/store-media";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("store audio autoplay", () => {
  it("requests autoplay while keeping the player controls available", () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);

    const { container } = render(
      <StoreAudioPlayer url="https://cdn.example.com/store-music.mp3" />,
    );

    const player = container.querySelector("audio");
    expect(player).not.toBeNull();
    expect(player).toHaveAttribute("autoplay");
    expect(player).toHaveAttribute("controls");
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  it("explains when the browser blocks automatic playback", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(
      new DOMException("Playback requires a user gesture", "NotAllowedError"),
    );

    const { container } = render(
      <StoreAudioPlayer url="https://cdn.example.com/store-music.mp3" />,
    );

    expect(await screen.findByText(/browser blocked automatic audio/i)).toBeInTheDocument();
    expect(container.querySelector("audio")).toHaveAttribute("controls");
  });
});
