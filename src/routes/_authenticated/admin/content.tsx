
import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Image,
  LayoutGrid,
  Monitor,
  Music,
  Smartphone,
  Type,
  Video,
  ArrowUp,
  ArrowDown,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/admin/field";
import { MediaPicker } from "@/components/admin/media-picker";
import { PaymentMethodEditor } from "@/components/admin/payment-method-editor";
import { Homepage } from "@/components/store/homepage";
import { AboutContent, PoliciesContent } from "@/components/store/info-content";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { uploadMedia, useSettings, usePublicProducts } from "@/lib/store";
import { saveAndVerifySettings, settingsEqual } from "@/lib/store-settings";
import {
  STOREFRONT_FONTS,
  storeDesign,
  storefrontFont,
} from "@/lib/store-design";

const contactFields = [
  ["contact_email", "Contact email"],
  ["contact_phone", "Contact phone"],
  ["instagram_handle", "Instagram handle"],
  ["instagram_url", "Instagram link"],
  ["tiktok_url", "TikTok link"],
  ["twitter_url", "X / Twitter link"],
] as const;

const mediaLimits = {
  video: 100 * 1024 * 1024,
  audio: 20 * 1024 * 1024,
};

type RadioTrack = {
  id: string;
  title: string;
  artist: string;
  url: string;
};

type Section =
  | "banner"
  | "products"
  | "content"
  | "appearance"
  | "payments"
  | "media"
  | "radio"
  | "settings";

function parseRadioPlaylist(value: string | undefined): RadioTrack[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (track): track is RadioTrack =>
        typeof track?.id === "string" &&
        typeof track?.title === "string" &&
        typeof track?.artist === "string" &&
        typeof track?.url === "string" &&
        track.url.startsWith("https://"),
    );
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/_authenticated/admin/content")({
  head: () =>
    pageHead(
      "Store Editor — ANOMIE Admin",
      "Design your storefront and preview changes before publishing.",
    ),
  component: Content,
});

function Content() {
  const {
    data: settings,
    isLoading: settingsLoading,
    error: settingsError,
    refetch: refetchSettings,
  } = useSettings();

  const { data: products } = usePublicProducts();
  const client = useQueryClient();

  const [form, setForm] = useState<Record<string, string>>({});
  const [baseline, setBaseline] = useState<Record<string, string>>({});
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveNeedsVerification, setSaveNeedsVerification] = useState(false);
  const [uploading, setUploading] = useState<"video" | "audio" | null>(null);
  const [section, setSection] = useState<Section>("banner");
  const [mobile, setMobile] = useState(false);

  const dirty = !settingsEqual(form, baseline);
  const draftDirty = useRef(false);
  draftDirty.current = dirty;

  const radioTracks = parseRadioPlaylist(form["radio_playlist"]);

  useEffect(() => {
    if (settings && !draftDirty.current) {
      setForm(settings);
      setBaseline(settings);
      setSettingsLoaded(true);
    }
  }, [settings]);

  const blocker = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: dirty,
    withResolver: true,
  });

  const design = storeDesign(form);
  const font = storefrontFont(form);

  const update = (key: string, value: string) => {
    if (!saveNeedsVerification) setSaveError("");
    setForm((current) => ({ ...current, [key]: value }));
  };

  function updateRadioPlaylist(tracks: RadioTrack[]) {
    update("radio_playlist", JSON.stringify(tracks));
  }

  function updateRadioTrack(
    id: string,
    field: "title" | "artist",
    value: string,
  ) {
    updateRadioPlaylist(
      radioTracks.map((track) =>
        track.id === id ? { ...track, [field]: value } : track,
      ),
    );
  }

  function moveRadioTrack(index: number, direction: -1 | 1) {
    const destination = index + direction;
    if (destination < 0 || destination >= radioTracks.length) return;

    const reordered = [...radioTracks];
    [reordered[index], reordered[destination]] = [
      reordered[destination],
      reordered[index],
    ];
    updateRadioPlaylist(reordered);
  }

  function removeRadioTrack(id: string) {
    updateRadioPlaylist(radioTracks.filter((track) => track.id !== id));
  }

  async function uploadRadioFiles(files: FileList | null) {
    if (!files?.length) return;

    const selectedFiles = Array.from(files);
    const supportedTypes = [
      "audio/mpeg",
      "audio/wav",
      "audio/x-wav",
      "audio/ogg",
      "audio/webm",
      "audio/mp4",
    ];

    for (const file of selectedFiles) {
      if (!supportedTypes.includes(file.type)) {
        toast.error(`${file.name} is not a supported audio format`);
        return;
      }

      if (file.size > mediaLimits.audio) {
        toast.error(`${file.name} is larger than 20 MB`);
        return;
      }
    }

    setUploading("audio");

    try {
      const uploadedTracks: RadioTrack[] = [];

      for (const file of selectedFiles) {
        const asset = await uploadMedia(file, "store-audio");

        uploadedTracks.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          title: file.name.replace(/\.[^/.]+$/, ""),
          artist: "ANOMIE_ENT",
          url: asset.url,
        });
      }

      updateRadioPlaylist([...radioTracks, ...uploadedTracks]);
      toast.success(
        `${uploadedTracks.length} track${uploadedTracks.length === 1 ? "" : "s"} uploaded. Publish to save the playlist.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not upload radio tracks",
      );
    } finally {
      setUploading(null);
    }
  }

  async function reloadSavedSettings() {
    const result = await refetchSettings();

    if (result.error || !result.data) {
      const message = result.error?.message ?? "Could not load saved settings";
      setSaveError(message);
      toast.error(message);
      return;
    }

    setForm(result.data);
    setBaseline(result.data);
    setSaveNeedsVerification(false);
    setSaveError("");
    client.setQueryData(["settings"], result.data);
  }

  async function uploadStoreMedia(
    kind: "video" | "audio",
    file: File | undefined,
    settingKey = `${kind}_url`,
  ) {
    if (!file) return;

    const supportedTypes =
      kind === "video"
        ? ["video/mp4", "video/webm", "video/ogg"]
        : [
            "audio/mpeg",
            "audio/wav",
            "audio/x-wav",
            "audio/ogg",
            "audio/webm",
            "audio/mp4",
          ];

    if (!supportedTypes.includes(file.type)) {
      toast.error(`Choose a supported ${kind} file`);
      return;
    }

    if (file.size > mediaLimits[kind]) {
      toast.error(
        `${kind === "video" ? "Video" : "Audio"} files must be ${
          kind === "video" ? "100 MB" : "20 MB"
        } or smaller`,
      );
      return;
    }

    setUploading(kind);

    try {
      const asset = await uploadMedia(file, `store-${kind}`);
      update(settingKey, asset.url);
      toast.success(
        `${kind === "video" ? "Video" : "Audio"} uploaded. Preview it, then publish your changes.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : `Could not upload ${kind}`,
      );
    } finally {
      setUploading(null);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();

    if (!settingsLoaded || settingsLoading || settingsError || !settings) {
      setSaveError(
        "Saved settings are not available yet. Wait for them to load, then try again.",
      );
      return;
    }

    for (const key of [
      "instagram_url",
      "tiktok_url",
      "twitter_url",
      "video_url",
      "intro_video_url",
      "audio_url",
    ]) {
      if (form[key] && !/^https:\/\//i.test(form[key] ?? "")) {
        setSection(
          key === "video_url" ||
            key === "intro_video_url" ||
            key === "audio_url"
            ? "media"
            : "settings",
        );
        setSaveError("Links must start with https://");
        return;
      }
    }

    setSaving(true);
    setSaveError("");
    setSaveNeedsVerification(false);

    let writeAttempted = false;

    try {
      const persisted = await saveAndVerifySettings(
        form,
        async (rows) => {
          writeAttempted = true;

          const result = await supabase
            .from("site_settings")
            .upsert(
              rows.map(({ key, value }) => ({
                key,
                value,
                updated_at: new Date().toISOString(),
              })),
            );

          if (result.error) throw result.error;
        },
        async () => {
          const result = await supabase
            .from("site_settings")
            .select("key,value");

          if (result.error) throw result.error;
          return result.data ?? [];
        },
      );

      setForm(persisted);
      setBaseline(persisted);
      client.setQueryData(["settings"], persisted);
      toast.success("Storefront changes published");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save store design";

      setSaveError(message);
      setSaveNeedsVerification(writeAttempted);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-[1600px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Online store / Customize
          </p>
          <h1 className="mt-1 text-2xl">Store editor</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Preview edits locally. Publishing saves them for customers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span role="status" className="mr-2 text-xs text-muted-foreground">
            {saving
              ? "Saving and verifying…"
              : settingsLoading || !settingsLoaded
                ? "Loading saved settings…"
                : settingsError
                  ? "Could not verify saved settings"
                  : saveNeedsVerification
                    ? "Save status needs verification"
                    : dirty
                      ? "Unsaved preview"
                      : "Saved settings"}
          </span>

          <Button
            type="button"
            variant="outline"
            disabled={!dirty || saving}
            onClick={() => {
              setForm(baseline);
              if (!saveNeedsVerification) setSaveError("");
            }}
          >
            Discard
          </Button>

          <Button
            type="submit"
            disabled={
              saving ||
              !settingsLoaded ||
              settingsLoading ||
              Boolean(settingsError) ||
              !settings ||
              !dirty
            }
          >
            <Check />
            {saving ? "Publishing…" : "Publish changes"}
          </Button>
        </div>
      </div>

      {settingsLoading && (
        <p role="status" className="mb-4 text-sm text-muted-foreground">
          Loading saved storefront settings…
        </p>
      )}

      {settingsError && (
        <p role="alert" className="mb-4 border border-destructive p-3 text-sm">
          Could not load saved storefront settings. {settingsError.message}
        </p>
      )}

      {saveError && (
        <p role="alert" className="mb-4 border border-destructive p-3 text-sm">
          {saveError}
          {saveNeedsVerification && (
            <Button
              type="button"
              variant="link"
              className="ml-2 h-auto p-0"
              onClick={() => void reloadSavedSettings()}
            >
              Reload saved values
            </Button>
          )}
        </p>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="border bg-background">
          <div className="border-b p-4">
            <h2 className="text-sm">Store controls</h2>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {(
                [
                  ["banner", "Banner", Image],
                  ["products", "Products", LayoutGrid],
                  ["content", "About & policies", Type],
                  ["appearance", "Typography", Type],
                  ["payments", "Payments", Check],
                  ["media", "Video & audio", Video],
                  ["radio", "ANOMIE RADIO", Music],
                  ["settings", "Contact", Type],
                ] as const
              ).map(([key, label, Icon]) => (
                <Button
                  key={key}
                  type="button"
                  variant={section === key ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSection(key)}
                >
                  <Icon />
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <fieldset
            disabled={
              saving ||
              !settingsLoaded ||
              settingsLoading ||
              Boolean(settingsError)
            }
            className="space-y-5 p-4 disabled:opacity-70"
          >
            {section === "banner" && (
              <>
                <h3 className="text-sm">Homepage banner</h3>

                <label className="flex gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={design.showBanner}
                    onChange={(event) =>
                      update("show_banner", String(event.target.checked))
                    }
                  />
                  Show banner
                </label>

                <MediaPicker
                  label="Choose banner image"
                  onSelect={(url) => update("hero_image", url)}
                />

                <Button
                  type="button"
                  variant="link"
                  className="px-0"
                  onClick={() => update("hero_image", "")}
                >
                  Use deer image
                </Button>

                <Field label="Banner title">
                  <Input
                    value={form["hero_title"] ?? ""}
                    onChange={(event) =>
                      update("hero_title", event.target.value)
                    }
                  />
                </Field>

                <Field label="Banner subtitle">
                  <Input
                    value={form["hero_subtitle"] ?? ""}
                    onChange={(event) =>
                      update("hero_subtitle", event.target.value)
                    }
                  />
                </Field>

                <label className="flex gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={design.showBannerCopy}
                    onChange={(event) =>
                      update("show_banner_copy", String(event.target.checked))
                    }
                  />
                  Show banner text
                </label>

                <Field
                  label="Banner height"
                  hint={`${design.bannerHeight}px`}
                >
                  <Input
                    aria-label="Banner height"
                    type="range"
                    min="300"
                    max="900"
                    step="20"
                    value={design.bannerHeight}
                    onChange={(event) =>
                      update("banner_height", event.target.value)
                    }
                  />
                </Field>

                <Field label="Image display">
                  <select
                    className="w-full border bg-background p-2"
                    value={design.bannerFit}
                    onChange={(event) =>
                      update("banner_fit", event.target.value)
                    }
                  >
                    <option value="contain">Show whole image</option>
                    <option value="cover">Fill banner (crop edges)</option>
                  </select>
                </Field>

                <label className="flex gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={design.showPaymentMethods}
                    onChange={(event) =>
                      update(
                        "show_payment_methods",
                        String(event.target.checked),
                      )
                    }
                  />
                  Show enabled payment options in banner
                </label>
              </>
            )}

            {section === "products" && (
              <>
                <h3 className="text-sm">Product grid</h3>

                <label className="flex gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={design.showProducts}
                    onChange={(event) =>
                      update("show_products", String(event.target.checked))
                    }
                  />
                  Show products
                </label>

                <Field label="Homepage product heading">
                  <Input
                    value={form["home_heading"] ?? ""}
                    onChange={(event) =>
                      update("home_heading", event.target.value)
                    }
                  />
                </Field>

                <Field label="Desktop columns">
                  <select
                    className="w-full border bg-background p-2"
                    value={design.columns}
                    onChange={(event) =>
                      update("product_columns", event.target.value)
                    }
                  >
                    <option value="2">2 columns</option>
                    <option value="3">3 columns</option>
                    <option value="4">4 columns · catalog style</option>
                  </select>
                </Field>

                <Button asChild variant="outline" className="w-full">
                  <Link to="/admin/products">
                    Manage products & descriptions
                  </Link>
                </Button>

                <Button asChild variant="outline" className="w-full">
                  <Link to="/admin/media">Manage mockups & images</Link>
                </Button>
              </>
            )}

            {section === "content" && (
              <>
                <h3 className="text-sm">About the brand</h3>

                <Field label="Brand story">
                  <Textarea
                    rows={5}
                    value={form["brand_story"] ?? form["about"] ?? ""}
                    onChange={(event) =>
                      update("brand_story", event.target.value)
                    }
                  />
                </Field>

                <Field label="Brand description">
                  <Textarea
                    rows={4}
                    value={form["brand_description"] ?? ""}
                    onChange={(event) =>
                      update("brand_description", event.target.value)
                    }
                  />
                </Field>

                <h3 className="border-t pt-4 text-sm">Policies</h3>

                {(
                  [
                    ["shipping_policy", "Shipping policy"],
                    ["returns_policy", "Return & refund policy"],
                    ["privacy_policy", "Privacy policy"],
                    ["terms_policy", "Terms & conditions"],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key} label={label}>
                    <Textarea
                      rows={4}
                      value={form[key] ?? ""}
                      onChange={(event) => update(key, event.target.value)}
                    />
                  </Field>
                ))}
              </>
            )}

            {section === "appearance" && (
              <>
                <h3 className="text-sm">Storefront font</h3>

                <p className="text-xs text-muted-foreground">
                  Choose a type style and preview it before publishing.
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {STOREFRONT_FONTS.map((option) => (
                    <Button
                      key={option.value}
                      type="button"
                      variant={
                        font.value === option.value ? "default" : "outline"
                      }
                      aria-pressed={font.value === option.value}
                      onClick={() => update("store_font", option.value)}
                      style={{ fontFamily: option.family }}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>

                <div className="border p-4" style={{ fontFamily: font.family }}>
                  <p className="text-xl">
                    ANOMIE — independent streetwear
                  </p>
                  <p className="mt-2 text-sm">
                    The quick brown fox jumps over the lazy dog.
                  </p>
                </div>
              </>
            )}

            {section === "payments" && (
              <PaymentMethodEditor
                value={form["payment_methods_config"] ?? ""}
                onChange={(value) =>
                  update("payment_methods_config", value)
                }
              />
            )}

            {section === "media" && (
              <>
                <h3 className="text-sm">Website intro video</h3>

                <p className="text-xs text-muted-foreground">
                  Plays full-screen before the storefront. It starts muted
                  because browsers may block autoplay with sound.
                </p>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form["intro_video_enabled"] === "true"}
                    onChange={(event) =>
                      update(
                        "intro_video_enabled",
                        String(event.target.checked),
                      )
                    }
                  />
                  Enable intro video
                </label>

                <Field label="Intro video URL">
                  <Input
                    type="url"
                    placeholder="https://"
                    value={form["intro_video_url"] ?? ""}
                    onChange={(event) =>
                      update("intro_video_url", event.target.value)
                    }
                  />
                </Field>

                <Field
                  label={
                    uploading === "video"
                      ? "Uploading intro video…"
                      : "Upload intro video (MP4, WebM or Ogg · max 100 MB)"
                  }
                >
                  <Input
                    type="file"
                    accept="video/mp4,video/webm,video/ogg"
                    disabled={Boolean(uploading)}
                    onChange={(event) =>
                      void uploadStoreMedia(
                        "video",
                        event.target.files?.[0],
                        "intro_video_url",
                      )
                    }
                  />
                </Field>

                <Field label="Intro playback">
                  <select
                    className="w-full border bg-background p-2"
                    value={form["intro_video_play_mode"] ?? "once_per_session"}
                    onChange={(event) =>
                      update("intro_video_play_mode", event.target.value)
                    }
                  >
                    <option value="once_per_session">Once per session</option>
                    <option value="every_visit">Every visit</option>
                  </select>
                </Field>

                {form["intro_video_url"] && (
                  <div className="space-y-2">
                    <video
                      key={form["intro_video_url"]}
                      src={form["intro_video_url"]}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-64 w-full bg-black"
                      aria-label="Intro video preview"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => update("intro_video_url", "")}
                    >
                      Remove intro video
                    </Button>
                  </div>
                )}

                <h3 className="border-t pt-4 text-sm">Store video</h3>

                <Field label="Video URL">
                  <Input
                    type="url"
                    placeholder="https://"
                    value={form["video_url"] ?? ""}
                    onChange={(event) =>
                      update("video_url", event.target.value)
                    }
                  />
                </Field>

                <Field
                  label={
                    uploading === "video"
                      ? "Uploading video…"
                      : "Upload video (MP4, WebM or Ogg · max 100 MB)"
                  }
                >
                  <Input
                    type="file"
                    accept="video/mp4,video/webm,video/ogg"
                    disabled={Boolean(uploading)}
                    onChange={(event) =>
                      void uploadStoreMedia(
                        "video",
                        event.target.files?.[0],
                      )
                    }
                  />
                </Field>

                <Field label="Video placement">
                  <select
                    className="w-full border bg-background p-2"
                    value={form["video_placement"] ?? "home"}
                    onChange={(event) =>
                      update("video_placement", event.target.value)
                    }
                  >
                    <option value="home">Homepage</option>
                    <option value="about">About page</option>
                    <option value="shop">Shop page</option>
                  </select>
                </Field>

                {form["video_url"] && (
                  <div className="space-y-2">
                    <video
                      key={form["video_url"]}
                      src={form["video_url"]}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-64 w-full bg-black"
                      aria-label="Video preview"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => update("video_url", "")}
                    >
                      Remove video from storefront
                    </Button>
                  </div>
                )}

                <h3 className="border-t pt-4 text-sm">Store audio</h3>

                <Field label="Audio URL">
                  <Input
                    type="url"
                    placeholder="https://"
                    value={form["audio_url"] ?? ""}
                    onChange={(event) =>
                      update("audio_url", event.target.value)
                    }
                  />
                </Field>

                <Field
                  label={
                    uploading === "audio"
                      ? "Uploading audio…"
                      : "Upload audio (MP3, WAV, Ogg or WebM · max 20 MB)"
                  }
                >
                  <Input
                    type="file"
                    accept="audio/mpeg,audio/wav,audio/ogg,audio/webm,audio/mp4"
                    disabled={Boolean(uploading)}
                    onChange={(event) =>
                      void uploadStoreMedia(
                        "audio",
                        event.target.files?.[0],
                      )
                    }
                  />
                </Field>

                {form["audio_url"] && (
                  <div className="space-y-2">
                    <audio
                      key={form["audio_url"]}
                      src={form["audio_url"]}
                      controls
                      preload="none"
                      className="w-full"
                      aria-label="Audio preview"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => update("audio_url", "")}
                    >
                      Remove audio from storefront
                    </Button>
                  </div>
                )}

                <p className="text-xs text-muted-foreground">
                  Store audio attempts to autoplay when a customer opens the
                  site. Some browsers block sound until the customer
                  interacts; visible audio controls remain available.
                </p>
              </>
            )}

            {section === "radio" && (
              <>
                <div>
                  <h3 className="text-sm font-semibold tracking-wider">
                    ANOMIE_ENT RADIO
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Build the soundtrack for your storefront. Upload tracks,
                    edit their details, and arrange the listening order.
                  </p>
                </div>

                <div className="border p-3">
                  <p className="mb-2 text-sm font-medium">
                    Upload music
                  </p>
                  <Field label="Add audio files (MP3, WAV, Ogg, WebM · max 20 MB each)">
                    <Input
                      type="file"
                      accept="audio/mpeg,audio/wav,audio/ogg,audio/webm,audio/mp4"
                      multiple
                      disabled={Boolean(uploading)}
                      onChange={(event) => {
                        void uploadRadioFiles(event.target.files);
                        event.currentTarget.value = "";
                      }}
                    />
                  </Field>
                  {uploading === "audio" && (
                    <p role="status" className="mt-2 text-xs text-muted-foreground">
                      Uploading radio tracks…
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">
                    Playlist ({radioTracks.length} tracks)
                  </p>
                  {radioTracks.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateRadioPlaylist([])}
                    >
                      Clear playlist
                    </Button>
                  )}
                </div>

                {radioTracks.length === 0 ? (
                  <div className="border border-dashed p-6 text-center">
                    <Music className="mx-auto mb-2 h-7 w-7 text-muted-foreground" />
                    <p className="text-sm">Your playlist is empty.</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Upload audio files to start building ANOMIE RADIO.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {radioTracks.map((track, index) => (
                      <div key={track.id} className="space-y-3 border p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wider">
                              Track {index + 1}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {track.title}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              aria-label={`Move ${track.title} up`}
                              disabled={index === 0}
                              onClick={() => moveRadioTrack(index, -1)}
                            >
                              <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              aria-label={`Move ${track.title} down`}
                              disabled={index === radioTracks.length - 1}
                              onClick={() => moveRadioTrack(index, 1)}
                            >
                              <ArrowDown className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              aria-label={`Remove ${track.title}`}
                              onClick={() => removeRadioTrack(track.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        <Field label="Song title">
                          <Input
                            value={track.title}
                            onChange={(event) =>
                              updateRadioTrack(
                                track.id,
                                "title",
                                event.target.value,
                              )
                            }
                          />
                        </Field>

                        <Field label="Artist">
                          <Input
                            value={track.artist}
                            onChange={(event) =>
                              updateRadioTrack(
                                track.id,
                                "artist",
                                event.target.value,
                              )
                            }
                          />
                        </Field>

                        <audio
                          src={track.url}
                          controls
                          preload="none"
                          className="w-full"
                          aria-label={`Preview ${track.title}`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-xs text-muted-foreground">
                  Changes are drafts until you press Publish changes at the
                  top of the editor. The storefront plays tracks in the order
                  shown here and moves to the next track automatically.
                </p>
              </>
            )}

            {section === "settings" && (
              <>
                <h3 className="text-sm">Store messages & contact</h3>

                <Field label="Announcement">
                  <Input
                    value={form["announcement"] ?? ""}
                    onChange={(event) =>
                      update("announcement", event.target.value)
                    }
                  />
                </Field>

                <Field label="Promotional message">
                  <Input
                    value={form["promo"] ?? ""}
                    onChange={(event) => update("promo", event.target.value)}
                  />
                </Field>

                <p className="text-xs text-muted-foreground">
                  Leave a message blank to hide its bar.
                </p>

                {contactFields.map(([key, label]) => (
                  <Field key={key} label={label}>
                    <Input
                      value={form[key] ?? ""}
                      onChange={(event) =>
                        update(key, event.target.value)
                      }
                    />
                  </Field>
                ))}
              </>
            )}
          </fieldset>
        </aside>

        <section className="min-w-0 border bg-muted/40">
          <div className="flex items-center justify-between gap-2 border-b bg-background p-3">
            <p className="text-xs">
              Storefront preview{" "}
              <span className="text-muted-foreground">
                ·{" "}
                {saveNeedsVerification
                  ? "saved state unverified"
                  : dirty
                    ? "unpublished changes"
                    : "saved version"}
              </span>
            </p>

            <div className="flex gap-1">
              <Button
                type="button"
                size="icon"
                variant={mobile ? "ghost" : "secondary"}
                aria-label="Desktop preview"
                aria-pressed={!mobile}
                onClick={() => setMobile(false)}
              >
                <Monitor />
              </Button>

              <Button
                type="button"
                size="icon"
                variant={mobile ? "secondary" : "ghost"}
                aria-label="Phone preview"
                aria-pressed={mobile}
                onClick={() => setMobile(true)}
              >
                <Smartphone />
              </Button>
            </div>
          </div>

          <div className="max-h-[1100px] overflow-auto p-3 sm:p-5">
            <div
              className="mx-auto min-h-96 bg-background shadow-sm"
              style={{
                maxWidth: mobile ? 390 : undefined,
                fontFamily: font.family,
              }}
              data-testid="store-preview"
            >
              {form["announcement"] && (
                <div className="bg-primary p-2 text-center text-[10px] text-primary-foreground">
                  {form["announcement"]}
                </div>
              )}

              <div className="border-b p-5 text-center text-3xl">
                @anomie_ent
              </div>

              {section === "content" ? (
                <>
                  <AboutContent settings={form} />
                  <PoliciesContent settings={form} />
                </>
              ) : section === "media" ? (
                <div className="space-y-8 p-5">
                  {form["video_url"] ? (
                    <video
                      src={form["video_url"]}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-96 w-full bg-black"
                      aria-label="Video storefront preview"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Add a video to preview it here.
                    </p>
                  )}

                  {form["audio_url"] ? (
                    <audio
                      src={form["audio_url"]}
                      controls
                      preload="none"
                      className="w-full"
                      aria-label="Audio storefront preview"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Add audio to preview its storefront controls.
                    </p>
                  )}
                </div>
              ) : section === "radio" ? (
                <div className="space-y-3 p-5">
                  <p className="text-xs uppercase tracking-widest">
                    ANOMIE_ENT RADIO
                  </p>
                  <p className="text-sm">
                    {radioTracks.length} tracks in your playlist
                  </p>
                  {radioTracks.map((track, index) => (
                    <div
                      key={track.id}
                      className="flex items-center gap-3 border-b py-3"
                    >
                      <span className="text-xs text-muted-foreground">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {track.artist}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Homepage
                  settings={form}
                  products={products ?? []}
                  editing
                  onSelect={setSection}
                />
              )}

              <div className="border-t p-6 text-center text-xs text-muted-foreground">
                © ANOMIE
              </div>
            </div>
          </div>
        </section>
      </div>

      <DialogForUnsaved blocker={blocker} />
    </form>
  );
}

function DialogForUnsaved({
  blocker,
}: {
  blocker: ReturnType<typeof useBlocker>;
}) {
  return (
    <Dialog
      open={blocker.status === "blocked"}
      onOpenChange={(open) => {
        if (!open && blocker.status === "blocked") blocker.reset();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Leave without publishing?</DialogTitle>
          <DialogDescription>
            Your preview changes have not been published.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (blocker.status === "blocked") blocker.reset();
            }}
          >
            Keep editing
          </Button>

          <Button
            type="button"
            onClick={() => {
              if (blocker.status === "blocked") blocker.proceed();
            }}
          >
            Discard and leave
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
