
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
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
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SmartGarmentLayer } from "@/components/style/SmartGarmentLayer";

import {
  effectivePrice,
  isSoldOut,
  money,
  sortedImages,
  usePublicProducts,
  type ProductFull,
} from "@/lib/store";

import { pageHead } from "@/lib/seo";
import {
  getSmartFitPosition,
  type FitCategory,
} from "@/lib/style-smart-fit";

import { useStyleModelPose } from "@/lib/use-style-model-pose";

export const Route = createFileRoute("/_store/style")({
  head: () =>
    pageHead(
      "STYLE — ANOMIE",
      "Build your own look with ANOMIE and custom clothing.",
    ),
  component: StylePage,
});

type Category = "All" | "Tops" | "Bottoms" | "Shoes" | "Accessories";

type Layer = {
  id: string;
  name: string;
  image: string;
  source: "ANOMIE" | "Custom";
  category: Category;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  z: number;
};

type SavedLook = {
  id: string;
  name: string;
  model: "male" | "female";
  layers: Layer[];
  createdAt: number;
};

const STORAGE_KEY = "anomie_style_builder_v2";

const categories: Category[] = [
  "All",
  "Tops",
  "Bottoms",
  "Shoes",
  "Accessories",
];

function normalizeLayer(layer: Partial<Layer>): Layer {
  return {
    id: layer.id ?? crypto.randomUUID(),
    name: layer.name ?? "Clothing item",
    image: layer.image ?? "",
    source: layer.source === "Custom" ? "Custom" : "ANOMIE",
    category: layer.category ?? "Tops",
    x: Number.isFinite(layer.x) ? layer.x! : 50,
    y: Number.isFinite(layer.y) ? layer.y! : 50,
    width: Number.isFinite(layer.width) ? layer.width! : 40,
    height: Number.isFinite(layer.height) ? layer.height! : 30,
    rotation: Number.isFinite(layer.rotation) ? layer.rotation! : 0,
    z: Number.isFinite(layer.z) ? layer.z! : 1,
  };
}

function getCategory(product: ProductFull): Category {
  const text = [
    product.name,
    product.description,
    ...(product.tags ?? []),
  ]
    .join(" ")
    .toLowerCase();

  if (/shoe|sneaker|boot|footwear|slide/.test(text)) {
    return "Shoes";
  }

  if (/pant|short|jean|trouser|skirt/.test(text)) {
    return "Bottoms";
  }

  if (/hat|cap|bag|belt|chain|beanie|sock|accessor/.test(text)) {
    return "Accessories";
  }

  return "Tops";
}

function isSmartCategory(category: Category): category is "Tops" | "Bottoms" {
  return category === "Tops" || category === "Bottoms";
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

  const [smartRendered, setSmartRendered] = useState<
    Record<string, boolean>
  >({});

  const stageRef = useRef<HTMLDivElement>(null);

  const dragRef = useRef<{
    id: string;
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const modelImage =
    model === "male"
      ? "/images/IMG_5319.jpeg"
      : "/images/IMG_5320.jpeg";

  // Detect the model's pose and convert landmarks into stage coordinates.
  const {
    landmarks,
    stageWidth,
    stageHeight,
    poseStatus,
  } = useStyleModelPose(modelImage, stageRef);

  // Keep this callback stable so the garment renderer does not repeatedly reset.
  const handleRenderStateChange = useCallback(
    (layerId: string, rendered: boolean) => {
      setSmartRendered((current) => {
        if (current[layerId] === rendered) {
          return current;
        }

        return {
          ...current,
          [layerId]: rendered,
        };
      });
    },
    [],
  );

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

  const selectedLayer = layers.find(
    (layer) => layer.id === selectedId,
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (isSoldOut(product)) return false;

      return (
        category === "All" ||
        getCategory(product) === category
      );
    });
  }, [products, category]);

  const visibleCustomItems = customItems.filter(
    (item) =>
      category === "All" || item.category === category,
  );

  function defaultPosition(cat: Category) {
    if (cat === "All") {
      return {
        x: 50,
        y: 50,
        width: 40,
        height: 30,
        rotation: 0,
      };
    }

    return getSmartFitPosition(cat as FitCategory, model);
  }

  function addLayer(
    name: string,
    image: string,
    source: "ANOMIE" | "Custom",
    cat: Category,
  ) {
    const position = defaultPosition(cat);

    const layer: Layer = {
      id: crypto.randomUUID(),
      name,
      image,
      source,
      category: cat,
      ...position,
      z: layers.length + 1,
    };

    setLayers((current) => [...current, layer]);
    setSelectedId(layer.id);
  }

  function addProduct(product: ProductFull) {
    const image = sortedImages(product.product_images)[0];

    if (!image) return;

    addLayer(
      product.name,
      image.url,
      "ANOMIE",
      getCategory(product),
    );
  }

  function uploadCustom(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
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

    reader.onload = () => {
      const image = String(reader.result);
      const cat = category === "All" ? "Tops" : category;

      const item: Layer = {
        id: crypto.randomUUID(),
        name: file.name.replace(/\.[^/.]+$/, ""),
        image,
        source: "Custom",
        category: cat,
        ...defaultPosition(cat),
        z: layers.length + 1,
      };

      setCustomItems((current) => [...current, item]);
      setLayers((current) => [...current, item]);
      setSelectedId(item.id);
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function startDrag(
    event: React.PointerEvent<HTMLDivElement>,
    layer: Layer,
  ) {
    event.preventDefault();
    event.stopPropagation();

    setSelectedId(layer.id);
    event.currentTarget.setPointerCapture(event.pointerId);

    dragRef.current = {
      id: layer.id,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: layer.x,
      startY: layer.y,
    };
  }

  function moveDrag(
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    if (!dragRef.current || !stageRef.current) return;

    const drag = dragRef.current;
    const bounds = stageRef.current.getBoundingClientRect();

    const dx =
      ((event.clientX - drag.pointerX) / bounds.width) * 100;

    const dy =
      ((event.clientY - drag.pointerY) / bounds.height) * 100;

    setLayers((current) =>
      current.map((layer) =>
        layer.id === drag.id
          ? {
              ...layer,
              x: Math.max(
                0,
                Math.min(100, drag.startX + dx),
              ),
              y: Math.max(
                0,
                Math.min(100, drag.startY + dy),
              ),
            }
          : layer,
      ),
    );
  }

  function stopDrag() {
    dragRef.current = null;
  }

  function updateSelected(
    property: "width" | "height" | "rotation",
    value: number,
  ) {
    if (!selectedId) return;

    setLayers((current) =>
      current.map((layer) =>
        layer.id === selectedId
          ? { ...layer, [property]: value }
          : layer,
      ),
    );
  }

  function resetSelected() {
    if (!selectedLayer) return;

    const position = defaultPosition(selectedLayer.category);

    setLayers((current) =>
      current.map((layer) =>
        layer.id === selectedId
          ? {
              ...layer,
              ...position,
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

    setSmartRendered((current) => {
      const next = { ...current };
      delete next[selectedId];
      return next;
    });

    setSelectedId(null);
  }

  function clearOutfit() {
    setLayers([]);
    setSmartRendered({});
    setSelectedId(null);
  }

  function saveLook() {
    if (!layers.length) return;

    const entry: SavedLook = {
      id: crypto.randomUUID(),
      name:
        lookName.trim() ||
        `ANOMIE Look ${saved.length + 1}`,
      model,
      layers: [...layers],
      createdAt: Date.now(),
    };

    const next = [entry, ...saved];

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(next),
      );

      setSaved(next);
      setLookName("");
    } catch {
      alert(
        "This outfit is too large to save. Try smaller image files.",
      );
    }
  }

  function loadLook(item: SavedLook) {
    setModel(item.model);
    setLayers(
      (item.layers ?? []).map(normalizeLayer),
    );
    setSmartRendered({});
    setSelectedId(null);

    document
      .getElementById("outfit-builder")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  function deleteLook(id: string) {
    const next = saved.filter(
      (item) => item.id !== id,
    );

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(next),
      );

      setSaved(next);
    } catch {
      alert(
        "Could not update saved outfits on this device.",
      );
    }
  }

  const outfitTotal = layers.reduce((sum, layer) => {
    if (layer.source !== "ANOMIE") return sum;

    const product = products.find(
      (item) => item.name === layer.name,
    );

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
          Build your own look with ANOMIE pieces and custom clothing.
        </p>

        <a
          href="#outfit-builder"
          className="mt-8 inline-flex items-center gap-2 border border-white px-5 py-3 text-xs uppercase tracking-widest"
        >
          Start styling
          <ArrowRight className="h-4 w-4" />
        </a>
      </section>

      <section
        id="outfit-builder"
        className="px-4 py-12 sm:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            01 / The builder
          </p>

          <h2 className="mt-2 text-3xl font-light sm:text-4xl">
            Build an outfit.
          </h2>

          <p className="mt-3 text-sm text-muted-foreground">
            Combine pieces from the ANOMIE collection with your own clothing.
          </p>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={
                      model === "male" ? "default" : "outline"
                    }
                    onClick={() => setModel("male")}
                  >
                    Male model
                  </Button>

                  <Button
                    size="sm"
                    variant={
                      model === "female" ? "default" : "outline"
                    }
                    onClick={() => setModel("female")}
                  >
                    Female model
                  </Button>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={clearOutfit}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Clear outfit
                </Button>
              </div>

              <div
                ref={stageRef}
                className="relative mx-auto w-full max-w-[520px] overflow-hidden border bg-[#e9e5df]"
                style={{
                  aspectRatio: "9 / 16",
                  touchAction: "pan-y",
                }}
                onPointerMove={moveDrag}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
              >
                <img
                  src={modelImage}
                  alt={
                    model === "male"
                      ? "Male ANOMIE model"
                      : "Female ANOMIE model"
                  }
                  className="absolute inset-0 h-full w-full object-cover"
                  draggable={false}
                />

                {layers.map((layer) => {
                  const canUseSmartFit =
                    isSmartCategory(layer.category) &&
                    landmarks !== null &&
                    stageWidth > 0 &&
                    stageHeight > 0;

                  if (canUseSmartFit) {
                    return (
                      <div
                        key={layer.id}
                        className="pointer-events-none absolute inset-0"
                        style={{ zIndex: layer.z + 2 }}
                      >
                        <SmartGarmentLayer
                          layerId={layer.id}
                          image={layer.image}
                          name={layer.name}
                          category={layer.category as "Tops" | "Bottoms"}
                          landmarks={landmarks}
                          stageWidth={stageWidth}
                          stageHeight={stageHeight}
                          onRenderStateChange={
                            handleRenderStateChange
                          }
                        />

                        {!smartRendered[layer.id] && (
                          <div
                            className="pointer-events-auto absolute cursor-move select-none"
                            style={{
                              left: `${layer.x}%`,
                              top: `${layer.y}%`,
                              width: `${layer.width}%`,
                              height: `${layer.height}%`,
                              transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                              zIndex: layer.z + 3,
                              touchAction: "none",
                            }}
                            onPointerDown={(event) =>
                              startDrag(event, layer)
                            }
                            onClick={() =>
                              setSelectedId(layer.id)
                            }
                          >
                            <img
                              src={layer.image}
                              alt={layer.name}
                              draggable={false}
                              className="pointer-events-none h-full w-full object-contain"
                            />
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={layer.id}
                      onPointerDown={(event) =>
                        startDrag(event, layer)
                      }
                      onClick={() =>
                        setSelectedId(layer.id)
                      }
                      className={`absolute cursor-move select-none ${
                        selectedId === layer.id
                          ? "outline outline-2 outline-black outline-offset-2"
                          : ""
                      }`}
                      style={{
                        left: `${layer.x}%`,
                        top: `${layer.y}%`,
                        width: `${layer.width}%`,
                        height: `${layer.height}%`,
                        transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                        transformOrigin: "center center",
                        zIndex: layer.z + 2,
                        touchAction: "none",
                      }}
                    >
                      <img
                        src={layer.image}
                        alt={layer.name}
                        draggable={false}
                        className="pointer-events-none h-full w-full object-contain"
                      />

                      {selectedId === layer.id && (
                        <span className="absolute -top-5 left-0 whitespace-nowrap bg-black px-2 py-1 text-[9px] text-white">
                          {layer.name}
                        </span>
                      )}
                    </div>
                  );
                })}

                {!layers.length && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/75 px-4 py-2 text-[10px] uppercase tracking-widest text-white">
                    Add clothing to start
                  </div>
                )}
              </div>

              <div className="mx-auto mt-3 max-w-[520px]">
                <p className="text-center text-[10px] text-muted-foreground">
                  {poseStatus === "loading" &&
                    "Preparing smart fitting…"}

                  {poseStatus === "ready" &&
                    "Model pose detected."}

                  {poseStatus === "unavailable" &&
                    "Pose not detected. Using standard clothing placement."}

                  {poseStatus === "error" &&
                    "Smart fitting unavailable. Using standard clothing placement."}
                </p>
              </div>

              <div className="mx-auto mt-4 max-w-[520px] border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium">
                      {selectedLayer
                        ? selectedLayer.name
                        : "Select a clothing item"}
                    </p>

                    <p className="mt-1 text-[10px] text-muted-foreground">
                      <Move className="mr-1 inline h-3 w-3" />
                      {selectedLayer &&
                      isSmartCategory(selectedLayer.category) &&
                      smartRendered[selectedLayer.id]
                        ? "Smart fitting positions this item using detected body landmarks."
                        : "Drag an item on the model to move it."}
                    </p>
                  </div>

                  {selectedLayer && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={resetSelected}
                        aria-label="Reset clothing position and size"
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
                    {!(
                      isSmartCategory(selectedLayer.category) &&
                      smartRendered[selectedLayer.id]
                    ) && (
                      <>
                        <div>
                          <div className="mb-2 flex justify-between text-xs">
                            <label htmlFor="layer-width">
                              Width
                            </label>
                            <span>
                              {Math.round(selectedLayer.width)}%
                            </span>
                          </div>

                          <input
                            id="layer-width"
                            type="range"
                            min="5"
                            max="100"
                            value={selectedLayer.width}
                            onChange={(event) =>
                              updateSelected(
                                "width",
                                Number(event.target.value),
                              )
                            }
                            className="w-full"
                          />
                        </div>

                        <div>
                          <div className="mb-2 flex justify-between text-xs">
                            <label htmlFor="layer-height">
                              Height
                            </label>
                            <span>
                              {Math.round(selectedLayer.height)}%
                            </span>
                          </div>

                          <input
                            id="layer-height"
                            type="range"
                            min="5"
                            max="100"
                            value={selectedLayer.height}
                            onChange={(event) =>
                              updateSelected(
                                "height",
                                Number(event.target.value),
                              )
                            }
                            className="w-full"
                          />
                        </div>

                        <div>
                          <div className="mb-2 flex justify-between text-xs">
                            <label htmlFor="layer-rotation">
                              Rotation
                            </label>
                            <span>
                              {selectedLayer.rotation}°
                            </span>
                          </div>

                          <input
                            id="layer-rotation"
                            type="range"
                            min="-180"
                            max="180"
                            value={selectedLayer.rotation}
                            onChange={(event) =>
                              updateSelected(
                                "rotation",
                                Number(event.target.value),
                              )
                            }
                            className="w-full"
                          />
                        </div>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            updateSelected("rotation", 0)
                          }
                        >
                          <RotateCw className="mr-2 h-4 w-4" />
                          Straighten item
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="border p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-light">
                    Clothing library
                  </h3>

                  <span className="text-xs text-muted-foreground">
                    {layers.length} pieces on model
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {(
                    ["All", "ANOMIE", "Custom"] as const
                  ).map((source) => (
                    <Button
                      key={source}
                      size="sm"
                      variant={
                        sourceFilter === source
                          ? "default"
                          : "outline"
                      }
                      onClick={() =>
                        setSourceFilter(source)
                      }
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
                      variant={
                        category === item
                          ? "default"
                          : "outline"
                      }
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
                      ANOMIE collection
                    </p>

                    {isLoading ? (
                      <p className="py-8 text-sm text-muted-foreground">
                        Loading products…
                      </p>
                    ) : error ? (
                      <p className="py-8 text-sm text-destructive">
                        Products could not be loaded.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {filteredProducts.map((product) => {
                          const image = sortedImages(
                            product.product_images,
                          )[0];

                          if (!image) return null;

                          return (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() =>
                                addProduct(product)
                              }
                              className="group text-left"
                            >
                              <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                                <img
                                  src={image.url}
                                  alt={product.name}
                                  className="h-full w-full object-cover transition group-hover:scale-105"
                                />

                                <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-black">
                                  <Plus className="h-4 w-4" />
                                </span>
                              </div>

                              <p className="mt-2 truncate text-xs">
                                {product.name}
                              </p>

                              <p className="mt-1 text-xs text-muted-foreground">
                                {money(effectivePrice(product))}
                              </p>
                            </button>
                          );
                        })}
                      </div>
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
                            onClick={() =>
                              addLayer(
                                item.name,
                                item.image,
                                "Custom",
                                item.category,
                              )
                            }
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

                            <p className="mt-2 truncate text-xs">
                              {item.name}
                            </p>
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
                    onChange={(event) =>
                      setLookName(event.target.value)
                    }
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

            <h2 className="mt-2 text-3xl font-light">
              Your looks.
            </h2>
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
                    <div
                      key={layer.id}
                      className="aspect-square bg-muted p-2"
                    >
                      <img
                        src={layer.image}
                        alt={layer.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-sm">
                  {item.name}
                </p>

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
