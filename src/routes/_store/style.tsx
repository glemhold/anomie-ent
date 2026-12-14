import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Bookmark,
  Plus,
  Trash2,
  Upload,
  Move,
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  Download,
  ChevronUp,
  ChevronDown,
  Lock,
  Unlock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  effectivePrice,
  isSoldOut,
  money,
  usePublicProducts,
} from "@/lib/store";

import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_store/style")({
  head: () =>
    pageHead(
      "STYLE — ANOMIE",
      "Build your own look with ANOMIE and custom clothing.",
    ),
  component: StylePage,
});

type Category = "All" | "Tops" | "Bottoms" | "Shoes" | "Accessories";

type BlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten";

type Layer = {
  id: string;
  name: string;
  image: string;
  source: "ANOMIE" | "Custom";
  category: Category;
  productId?: string;
  assetId?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  flipX: boolean;
  blendMode: BlendMode;
  z: number;
  locked: boolean;
};

type SavedLook = {
  id: string;
  name: string;
  model: "male" | "female";
  layers: Layer[];
  createdAt: number;
};

type StyleAsset = {
  id: string;
  productId: string;
  productName: string;
  image: string;
  category: Exclude<Category, "All">;
  price: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

const STORAGE_KEY = "anomie_style_builder_v3";
const STAGE_ASPECT = 9 / 16;

const categories: Category[] = [
  "All",
  "Tops",
  "Bottoms",
  "Shoes",
  "Accessories",
];

const blendModes: BlendMode[] = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
];

const categoryMap: Record<string, Exclude<Category, "All">> = {
  tops: "Tops",
  bottoms: "Bottoms",
  shoes: "Shoes",
  accessories: "Accessories",
};

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeLayer(layer: Partial<Layer>): Layer {
  return {
    id: layer.id ?? createId(),
    name: layer.name ?? "Clothing item",
    image: layer.image ?? "",
    source: layer.source === "Custom" ? "Custom" : "ANOMIE",
    category: layer.category ?? "Tops",
    productId: layer.productId,
    assetId: layer.assetId,
    x: Number.isFinite(layer.x) ? layer.x! : 50,
    y: Number.isFinite(layer.y) ? layer.y! : 50,
    width: Number.isFinite(layer.width) ? layer.width! : 40,
    height: Number.isFinite(layer.height) ? layer.height! : 30,
    rotation: Number.isFinite(layer.rotation) ? layer.rotation! : 0,
    opacity: Number.isFinite(layer.opacity) ? layer.opacity! : 1,
    flipX: layer.flipX ?? false,
    blendMode: layer.blendMode ?? "normal",
    z: Number.isFinite(layer.z) ? layer.z! : 1,
    locked: layer.locked ?? false,
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    if (!src.startsWith("data:")) {
      image.crossOrigin = "anonymous";
    }

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image could not be loaded."));
    image.src = src;
  });
}

function naturalImageSize(image: HTMLImageElement) {
  const ratio =
    image.naturalWidth > 0 && image.naturalHeight > 0
      ? image.naturalWidth / image.naturalHeight
      : image.width / image.height;

  if (!Number.isFinite(ratio) || ratio <= 0) {
    return { width: 46, height: 34 };
  }

  // Fit the original image proportions inside the model stage.
  // The item remains resizable after it has been added.
  const width = Math.min(88, (72 * ratio) / STAGE_ASPECT);
  const height = (width * STAGE_ASPECT) / ratio;

  return { width, height };
}

function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;

  context.drawImage(
    image,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
}

function StylePage() {
  const {
    data: products = [],
    isLoading,
    error,
  } = usePublicProducts();

  const [model, setModel] = useState<"male" | "female">("male");
  const [category, setCategory] = useState<Category>("All");
  const [sourceFilter, setSourceFilter] = useState<
    "All" | "ANOMIE" | "Custom"
  >("All");

  const [layers, setLayers] = useState<Layer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customItems, setCustomItems] = useState<Layer[]>([]);
  const [saved, setSaved] = useState<SavedLook[]>([]);
  const [lookName, setLookName] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [exporting, setExporting] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  const pointerRef = useRef<{
    id: string;
    mode: "move" | "resize";
    corner?: string;
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  const modelImage =
    model === "male"
      ? "/images/IMG_5319.jpeg"
      : "/images/IMG_5320.jpeg";

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          setSaved(
            parsed.map((item: SavedLook) => ({
              ...item,
              layers: (item.layers ?? []).map(normalizeLayer),
            })),
          );
        }
      }
    } catch {
      setSaved([]);
    }

    setStorageReady(true);
  }, []);

  const selectedLayer = layers.find((layer) => layer.id === selectedId);

  // Read the separate Style assets saved from the Owner Panel.
  // Only assets enabled for the currently selected model are shown.
  const styleAssets = useMemo<StyleAsset[]>(() => {
    const result: StyleAsset[] = [];

    for (const product of products) {
      if (isSoldOut(product)) continue;

      const assets = product.product_style_assets ?? [];

      for (const asset of assets) {
        if (!asset.enabled) continue;
        if (asset.model_type !== model) continue;

        const mappedCategory = categoryMap[asset.category];

        if (!mappedCategory) continue;

        result.push({
          id: asset.id,
          productId: product.id,
          productName: product.name,
          image: asset.image_url,
          category: mappedCategory,
          price: effectivePrice(product),
          x: Number(asset.default_x ?? 50),
          y: Number(asset.default_y ?? 50),
          width: Number(asset.default_width ?? 46),
          height: Number(asset.default_height ?? 34),
          rotation: Number(asset.default_rotation ?? 0),
        });
      }
    }

    return result;
  }, [products, model]);

  const filteredStyleAssets = styleAssets.filter(
    (asset) => category === "All" || asset.category === category,
  );

  const visibleCustomItems = customItems.filter(
    (item) => category === "All" || item.category === category,
  );

  function defaultPosition(cat: Category) {
    if (cat === "All") {
      return { x: 50, y: 50, width: 40, height: 30, rotation: 0 };
    }

    return {
      x: 50,
      y: cat === "Bottoms" ? 62 : 38,
      width: cat === "Bottoms" ? 48 : 46,
      height: cat === "Bottoms" ? 38 : 34,
      rotation: 0,
    };
  }

  async function addStyleAsset(asset: StyleAsset) {
    let initialSize = {
      width: asset.width,
      height: asset.height,
    };

    try {
      const image = await loadImage(asset.image);
      initialSize = naturalImageSize(image);
    } catch {
      // If image metadata cannot load, use the Owner Panel dimensions.
    }

    const layer = normalizeLayer({
      id: createId(),
      name: asset.productName,
      image: asset.image,
      source: "ANOMIE",
      category: asset.category,
      productId: asset.productId,
      assetId: asset.id,
      x: asset.x,
      y: asset.y,
      width: initialSize.width,
      height: initialSize.height,
      rotation: asset.rotation,
      locked: false,
      z: layers.length + 1,
    });

    setLayers((current) => [...current, layer]);
    setSelectedId(layer.id);
  }

  function addCustomLayer(item: Layer) {
    const layer = normalizeLayer({
      ...item,
      id: createId(),
      locked: false,
      z: layers.length + 1,
    });

    setLayers((current) => [...current, layer]);
    setSelectedId(layer.id);
  }

  function uploadCustom(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      alert("Please use an image smaller than 8 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = async () => {
      const imageSource = String(reader.result);
      const cat = category === "All" ? "Tops" : category;

      let initialSize = defaultPosition(cat);

      try {
        const image = await loadImage(imageSource);
        const naturalSize = naturalImageSize(image);
        initialSize = {
          ...initialSize,
          ...naturalSize,
        };
      } catch {
        // Keep the normal category size if image metadata is unavailable.
      }

      const item = normalizeLayer({
        id: createId(),
        name: file.name.replace(/\.[^/.]+$/, ""),
        image: imageSource,
        source: "Custom",
        category: cat,
        ...initialSize,
        locked: false,
        z: layers.length + 1,
      });

      setCustomItems((current) => [...current, item]);
      setLayers((current) => [...current, item]);
      setSelectedId(item.id);
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function beginPointer(
    event: PointerEvent<HTMLDivElement | HTMLButtonElement>,
    layer: Layer,
    mode: "move" | "resize",
    corner?: string,
  ) {
    event.preventDefault();
    event.stopPropagation();

    setSelectedId(layer.id);

    // A locked item can still be selected, but cannot be moved or resized.
    if (layer.locked) return;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture may not be available in every browser.
    }

    pointerRef.current = {
      id: layer.id,
      mode,
      corner,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      startWidth: layer.width,
      startHeight: layer.height,
          };
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const pointer = pointerRef.current;
    const stage = stageRef.current;

    if (!pointer || !stage) return;

    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const dx = ((event.clientX - pointer.pointerX) / bounds.width) * 100;
    const dy = ((event.clientY - pointer.pointerY) / bounds.height) * 100;

    setLayers((current) =>
      current.map((layer) => {
        if (layer.id !== pointer.id || layer.locked) return layer;

        if (pointer.mode === "move") {
          return {
            ...layer,
            x: Math.max(0, Math.min(100, pointer.startX + dx)),
            y: Math.max(0, Math.min(100, pointer.startY + dy)),
          };
        }

        const horizontal = pointer.corner?.includes("right") ? 1 : -1;
        const vertical = pointer.corner?.includes("bottom") ? 1 : -1;

        return {
          ...layer,
          width: Math.max(
            5,
            Math.min(100, pointer.startWidth + dx * horizontal),
          ),
          height: Math.max(
            5,
            Math.min(100, pointer.startHeight + dy * vertical),
          ),
        };
      }),
    );
  }

  function stopPointer() {
    pointerRef.current = null;
  }

  function updateSelected(property: keyof Layer, value: unknown) {
    if (!selectedId) return;

    const geometryProperties: (keyof Layer)[] = [
      "x",
      "y",
      "width",
      "height",
      "rotation",
    ];

    setLayers((current) =>
      current.map((layer) => {
        if (layer.id !== selectedId) return layer;

        if (layer.locked && geometryProperties.includes(property)) {
          return layer;
        }

        return { ...layer, [property]: value };
      }),
    );
  }

    function toggleLayerLock(layerId: string) {
    pointerRef.current = null;

    const currentlyLocked =
      layers.find((layer) => layer.id === layerId)?.locked ?? false;

    setLayers((current) =>
      current.map((layer) =>
        layer.id === layerId
          ? { ...layer, locked: !layer.locked }
          : layer,
      ),
    );

    // Locking deselects the item. Unlocking keeps it selected.
    setSelectedId(currentlyLocked ? layerId : null);
  }

  function resetSelected() {
    if (!selectedLayer || selectedLayer.locked) return;

    setLayers((current) =>
      current.map((layer) =>
        layer.id === selectedId
          ? {
              ...layer,
              ...defaultPosition(layer.category),
              opacity: 1,
              flipX: false,
              blendMode: "normal",
            }
          : layer,
      ),
    );
  }

  function removeSelected() {
    if (!selectedId) return;

    setLayers((current) =>
      current.filter((layer) => layer.id !== selectedId),
    );
    setSelectedId(null);
  }

  function moveLayer(direction: "up" | "down") {
    if (!selectedId) return;

    const ordered = [...layers].sort((a, b) => a.z - b.z);
    const index = ordered.findIndex((layer) => layer.id === selectedId);
    const target = direction === "up" ? index + 1 : index - 1;

    if (index < 0 || target < 0 || target >= ordered.length) return;

    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];

    setLayers(
      ordered.map((layer, position) => ({
        ...layer,
        z: position + 1,
      })),
    );
  }

  function clearOutfit() {
    setLayers([]);
    setSelectedId(null);
  }

  function saveLook() {
    if (!layers.length) return;

    const entry: SavedLook = {
      id: createId(),
      name: lookName.trim() || `ANOMIE Look ${saved.length + 1}`,
      model,
      layers: [...layers],
      createdAt: Date.now(),
    };

    const next = [entry, ...saved];

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(next);
      setLookName("");
    } catch {
      alert("This outfit is too large to save. Try smaller image files.");
    }
  }

  function loadLook(item: SavedLook) {
    setModel(item.model);
    setLayers((item.layers ?? []).map(normalizeLayer));
    setSelectedId(null);

    document
      .getElementById("outfit-builder")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  function deleteLook(id: string) {
    const next = saved.filter((item) => item.id !== id);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(next);
    } catch {
      alert("Could not update saved outfits on this device.");
    }
  }

  async function exportOutfit() {
    if (!stageRef.current || exporting) return;

    setExporting(true);

    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) throw new Error("Canvas is unavailable.");

      canvas.width = 900;
      canvas.height = 1600;

      const baseImage = await loadImage(modelImage);
      drawCover(context, baseImage, canvas.width, canvas.height);

      const orderedLayers = [...layers].sort((a, b) => a.z - b.z);

      for (const layer of orderedLayers) {
        const image = await loadImage(layer.image);

        const centerX = (layer.x / 100) * canvas.width;
        const centerY = (layer.y / 100) * canvas.height;
        const boxWidth = (layer.width / 100) * canvas.width;
        const boxHeight = (layer.height / 100) * canvas.height;

        const scale = Math.min(
          boxWidth / image.width,
          boxHeight / image.height,
        );

        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;

        context.save();
        context.globalAlpha = layer.opacity;
        context.globalCompositeOperation =
          layer.blendMode === "normal" ? "source-over" : layer.blendMode;

        context.translate(centerX, centerY);
        context.rotate((layer.rotation * Math.PI) / 180);
        context.scale(layer.flipX ? -1 : 1, 1);

        context.drawImage(
          image,
          -drawWidth / 2,
          -drawHeight / 2,
          drawWidth,
          drawHeight,
        );

        context.restore();
      }

      // Export as a PNG Blob for more reliable mobile downloads.
      const pngBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("PNG image could not be created."));
        }, "image/png");
      });

      const downloadUrl = URL.createObjectURL(pngBlob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "anomie-outfit.png";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();

      // Delay cleanup so mobile browsers can begin the download.
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60000);
    } catch {
      alert(
        "Export could not finish. An image may block canvas export because of its hosting permissions.",
      );
    } finally {
      setExporting(false);
    }
  }

  const outfitTotal = layers.reduce((sum, layer) => {
    if (layer.source !== "ANOMIE" || !layer.productId) return sum;

    const product = products.find((item) => item.id === layer.productId);
    return sum + (product ? effectivePrice(product) : 0);
  }, 0);

  return (
    <main className="min-h-screen">
      <section className="relative bg-[#171717] px-5 py-16 text-white sm:px-10">
        <p className="text-[10px] uppercase tracking-[0.4em]">
          ANOMIE_ENT / STYLE
        </p>

        <h1 className="mt-4 text-5xl font-light sm:text-7xl">
          Your style. Your rules.
        </h1>

        <p className="mt-4 max-w-lg text-sm text-white/70">
          Build your own look using ANOMIE models, ANOMIE pieces, and your own clothing.
        </p>

        <a
          href="#outfit-builder"
          className="mt-8 inline-flex items-center gap-2 border border-white px-5 py-3 text-xs uppercase tracking-widest"
        >
          Start styling
          <ArrowRight className="h-4 w-4" />
        </a>
      </section>

      <section id="outfit-builder" className="px-4 py-12 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            01 / The builder
          </p>

          <h2 className="mt-2 text-3xl font-light sm:text-4xl">
            Build an outfit.
          </h2>

          <p className="mt-3 text-sm text-muted-foreground">
            Style clothing directly on ANOMIE's own models.
          </p>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={model === "male" ? "default" : "outline"}
                    onClick={() => setModel("male")}
                  >
                    Male model
                  </Button>

                  <Button
                    size="sm"
                    variant={model === "female" ? "default" : "outline"}
                    onClick={() => setModel("female")}
                  >
                    Female model
                  </Button>
                </div>

                <Button size="sm" variant="outline" onClick={clearOutfit}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Clear outfit
                </Button>
              </div>

              <div
                ref={stageRef}
                className="relative mx-auto w-full max-w-[520px] overflow-hidden border bg-[#e9e5df]"
                style={{ aspectRatio: "9 / 16", touchAction: "none" }}
                onPointerMove={movePointer}
                onPointerUp={stopPointer}
                onPointerCancel={stopPointer}
                onLostPointerCapture={stopPointer}
              >
                <img
                  src={modelImage}
                  alt={model === "male" ? "ANOMIE male model" : "ANOMIE female model"}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  draggable={false}
                />

                {[...layers]
                  .sort((a, b) => a.z - b.z)
                  .map((layer) => (
                    <div
                      key={layer.id}
                      onPointerDown={(event) =>
                        beginPointer(event, layer, "move")
                      }
                      onClick={() => setSelectedId(layer.id)}
                      className={`absolute select-none ${
                        selectedId === layer.id && !layer.locked
                          ? "outline outline-2 outline-black outline-offset-2"
                          : ""
                      }`}
                      style={{
                        left: `${layer.x}%`,
                        top: `${layer.y}%`,
                        width: `${layer.width}%`,
                        height: `${layer.height}%`,
                        opacity: layer.opacity,
                        mixBlendMode:
                          layer.blendMode === "normal"
                            ? "normal"
                            : layer.blendMode,
                        transform: `translate(-50%, -50%) rotate(${layer.rotation}deg) scaleX(${layer.flipX ? -1 : 1})`,
                        transformOrigin: "center center",
                        zIndex: layer.z + 2,
                        touchAction: "none",
                        cursor: layer.locked ? "default" : "move",
                      }}
                    >
                      <img
                        src={layer.image}
                        alt={layer.name}
                        draggable={false}
                        className="pointer-events-none h-full w-full object-contain"
                      />

                      {selectedId === layer.id && (
                        <>
                          <span className="pointer-events-none absolute -top-6 left-0 whitespace-nowrap bg-black px-2 py-1 text-[9px] text-white">
                            {layer.name}
                            {layer.locked ? " · LOCKED" : ""}
                          </span>

                          <button
                            type="button"
                            aria-label={
                              layer.locked
                                ? "Unlock clothing item"
                                : "Lock clothing item"
                            }
                            title={layer.locked ? "Unlock item" : "Lock item"}
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleLayerLock(layer.id);
                            }}
                            className="absolute -right-3 -top-3 z-30 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-black text-white shadow"
                          >
                            {layer.locked ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : (
                              <Unlock className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {!layer.locked &&
                            [
                              ["top-left", "-top-2 -left-2"],
                              ["top-right", "-top-2 -right-2"],
                              ["bottom-left", "-bottom-2 -left-2"],
                              ["bottom-right", "-bottom-2 -right-2"],
                            ].map(([corner, position]) => (
                              <button
                                key={corner}
                                type="button"
                                aria-label={`Resize ${layer.name} ${corner}`}
                                onPointerDown={(event) =>
                                  beginPointer(event, layer, "resize", corner)
                                }
                                className={`absolute ${position} h-4 w-4 rounded-full border-2 border-white bg-black`}
                                style={{ touchAction: "none", zIndex: 20 }}
                              />
                            ))}
                        </>
                      )}
                    </div>
                  ))}

                {!layers.length && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/75 px-4 py-2 text-[10px] uppercase tracking-widest text-white">
                    Add clothing to start
                  </div>
                )}
              </div>

              <div className="mx-auto mt-4 max-w-[520px] border p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium">
                      {selectedLayer ? selectedLayer.name : "Select a clothing item"}
                    </p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {selectedLayer?.locked ? (
                        <>
                          <Lock className="mr-1 inline h-3 w-3" />
                          Locked. Unlock to move, resize, or rotate.
                                                  </>}
                      ) : (
                        <>
                          <Move className="mr-1 inline h-3 w-3" />
                          Drag to move. Drag a corner to resize.
                        </>
                      )}
                    </p>
                  </div>

                  {selectedLayer && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moveLayer("up")}
                        aria-label="Bring layer forward"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moveLayer("down")}
                        aria-label="Send layer backward"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={resetSelected}
                        disabled={selectedLayer.locked}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={removeSelected}
                      >
                        <Trash2 className="mr-1 h-4 w-4" />
                        Remove
                      </Button>
                    </div>
                  )}
                </div>

                {selectedLayer && (
                  <div className="mt-5 space-y-5">
                    <div>
                      <div className="mb-2 flex justify-between text-xs">
                        <label htmlFor="layer-width">Width</label>
                        <span>{Math.round(selectedLayer.width)}%</span>
                      </div>
                      <input
                        id="layer-width"
                        type="range"
                        min="5"
                        max="100"
                        value={selectedLayer.width}
                        disabled={selectedLayer.locked}
                        onChange={(event) =>
                          updateSelected("width", Number(event.target.value))
                        }
                        className="w-full"
                      />
                    </div>

                    <div>
                      <div className="mb-2 flex justify-between text-xs">
                        <label htmlFor="layer-height">Height</label>
                        <span>{Math.round(selectedLayer.height)}%</span>
                      </div>
                      <input
                        id="layer-height"
                        type="range"
                        min="5"
                        max="100"
                        value={selectedLayer.height}
                        disabled={selectedLayer.locked}
                        onChange={(event) =>
                          updateSelected("height", Number(event.target.value))
                        }
                        className="w-full"
                      />
                    </div>

                    <div>
                      <div className="mb-2 flex justify-between text-xs">
                        <label htmlFor="layer-rotation">Rotation</label>
                        <span>{selectedLayer.rotation}°</span>
                      </div>
                      <input
                        id="layer-rotation"
                        type="range"
                        min="-180"
                        max="180"
                        value={selectedLayer.rotation}
                        disabled={selectedLayer.locked}
                        onChange={(event) =>
                          updateSelected("rotation", Number(event.target.value))
                        }
                        className="w-full"
                      />
                    </div>

                    <div>
                      <div className="mb-2 flex justify-between text-xs">
                        <label htmlFor="layer-opacity">Opacity</label>
                        <span>{Math.round(selectedLayer.opacity * 100)}%</span>
                      </div>
                      <input
                        id="layer-opacity"
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={selectedLayer.opacity}
                        onChange={(event) =>
                          updateSelected("opacity", Number(event.target.value))
                        }
                        className="w-full"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateSelected("flipX", !selectedLayer.flipX)
                        }
                      >
                        <FlipHorizontal className="mr-2 h-4 w-4" />
                        Flip horizontally
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateSelected("rotation", 0)}
                        disabled={selectedLayer.locked}
                      >
                        <RotateCw className="mr-2 h-4 w-4" />
                        Straighten
                      </Button>
                    </div>

                    <div>
                      <label htmlFor="blend-mode" className="mb-2 block text-xs">
                        Blend mode
                      </label>
                      <select
                        id="blend-mode"
                        value={selectedLayer.blendMode}
                        onChange={(event) =>
                          updateSelected("blendMode", event.target.value as BlendMode)
                        }
                        className="w-full border bg-background px-3 py-2 text-sm"
                      >
                        {blendModes.map((mode) => (
                          <option key={mode} value={mode}>
                            {mode}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <Button
                className="mt-4 w-full"
                onClick={exportOutfit}
                disabled={exporting}
              >
                <Download className="mr-2 h-4 w-4" />
                {exporting ? "Preparing image..." : "Export outfit as PNG"}
              </Button>
            </div>

            <div>
              <div className="border p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-light">Clothing library</h3>
                  <span className="text-xs text-muted-foreground">
                    {layers.length} pieces on model
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {(["All", "ANOMIE", "Custom"] as const).map((source) => (
                    <Button
                      key={source}
                      size="sm"
                      variant={sourceFilter === source ? "default" : "outline"}
                      onClick={() => setSourceFilter(source)}
                    >
                      {source}
                    </Button>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {categories.map((item) => (
                    <Button
                      key={item}
                      size="sm"
                      variant={category === item ? "default" : "outline"}
                      onClick={() => setCategory(item)}
                    >
                      {item}
                    </Button>
                  ))}
                </div>

                <label className="mt-5 flex cursor-pointer items-center justify-center gap-2 border border-dashed p-4 text-xs transition hover:bg-muted">
                  <Upload className="h-4 w-4" />
                  Upload custom clothing image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={uploadCustom}
                  />
                </label>

                <p className="mt-2 text-[10px] text-muted-foreground">
                  Transparent PNG images work best for clothing overlays.
                </p>

                {sourceFilter !== "Custom" && (
                  <div className="mt-6">
                    <p className="mb-3 text-xs uppercase tracking-widest">
                      ANOMIE Style collection · {model} model
                    </p>

                    {isLoading ? (
                      <p className="py-8 text-sm text-muted-foreground">
                        Loading Style assets…
                      </p>
                    ) : error ? (
                      <p className="py-8 text-sm text-destructive">
                        Products could not be loaded.
                      </p>
                    ) : filteredStyleAssets.length ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {filteredStyleAssets.map((asset) => (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={() => addStyleAsset(asset)}
                            className="group text-left"
                          >
                            <div className="relative aspect-[3/4] overflow-hidden bg-muted p-2">
                              <img
                                src={asset.image}
                                alt={asset.productName}
                                className="h-full w-full object-contain transition group-hover:scale-105"
                              />
                              <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-black">
                                <Plus className="h-4 w-4" />
                              </span>
                            </div>
                            <p className="mt-2 truncate text-xs">
                              {asset.productName}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {money(asset.price)}
                            </p>
                            <p className="mt-1 text-[9px] uppercase tracking-wider text-muted-foreground">
                              {asset.category}
                            </p>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="py-6 text-xs text-muted-foreground">
                        No enabled Style assets are available for this model and category yet. Add them in the Owner Panel product editor.
                      </p>
                    )}
                  </div>
                )}

                {sourceFilter !== "ANOMIE" && (
                  <div className="mt-7 border-t pt-5">
                    <p className="mb-3 text-xs uppercase tracking-widest">
                      Custom clothing
                    </p>

                    {visibleCustomItems.length ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {visibleCustomItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => addCustomLayer(item)}
                            className="text-left"
                          >
                            <div className="relative aspect-[3/4] bg-muted p-2">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-contain"
                              />
                              <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-black">
                                <Plus className="h-4 w-4" />
                              </span>
                            </div>
                            <p className="mt-2 truncate text-xs">{item.name}</p>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="py-5 text-xs text-muted-foreground">
                        Upload custom clothing to add it to this collection.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 border p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    ANOMIE product total
                  </span>
                  <span>{money(outfitTotal)}</span>
                </div>

                <p className="mt-1 text-[10px] text-muted-foreground">
                  Custom clothing is not included in this product total.
                </p>

                <div className="mt-4 space-y-2">
                  <Input
                    value={lookName}
                    onChange={(event) => setLookName(event.target.value)}
                    placeholder="Name your outfit"
                    maxLength={50}
                  />

                  <Button
                    className="w-full"
                    onClick={saveLook}
                    disabled={!layers.length || !storageReady}
                  >
                    <Bookmark className="mr-2 h-4 w-4" />
                    Save outfit
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
              02 / Saved styles
            </p>
            <h2 className="mt-2 text-3xl font-light">Your looks.</h2>
          </div>
          <span className="text-xs text-muted-foreground">
            {saved.length} saved
          </span>
        </div>

        {!saved.length ? (
          <div className="mt-6 border-y py-12 text-center">
            <Bookmark className="mx-auto h-5 w-5 text-muted-foreground" />
            <p className="mt-3 text-sm">
              Your saved outfits will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((item) => (
              <div key={item.id} className="border p-4">
                <div className="grid grid-cols-3 gap-2">
                  {item.layers.slice(0, 6).map((layer) => (
                    <div key={layer.id} className="aspect-square bg-muted p-2">
                      <img
                        src={layer.image}
                        alt={layer.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-sm">{item.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.layers.length} pieces · {item.model} model
                </p>

                <div className="mt-4 flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => loadLook(item)}
                  >
                    Edit outfit
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deleteLook(item.id)}
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
