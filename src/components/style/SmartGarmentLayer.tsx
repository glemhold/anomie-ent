
import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildGarmentMesh,
  type PoseLandmarks,
} from "@/lib/style-tryon-engine";
import { drawGarmentMesh } from "@/lib/style-tryon-renderer";

type Props = {
  image: string;
  name: string;
  category: "Tops" | "Bottoms";
  landmarks: PoseLandmarks | null;
  stageWidth: number;
  stageHeight: number;
};

export function SmartGarmentLayer({
  image,
  name,
  category,
  landmarks,
  stageWidth,
  stageHeight,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadedImage, setLoadedImage] = useState<string | null>(null);
  const [renderedMesh, setRenderedMesh] = useState<object | null>(null);

  const ready = loadedImage === image;

  const mesh = useMemo(() => {
    if (
      !ready ||
      !landmarks ||
      stageWidth <= 0 ||
      stageHeight <= 0
    ) {
      return null;
    }

    return buildGarmentMesh(
      category,
      landmarks,
      stageWidth,
      stageHeight,
      1,
      1,
    );
  }, [category, landmarks, ready, stageWidth, stageHeight]);

  useEffect(() => {
    if (!mesh || !ready) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const garmentImage = new Image();
    garmentImage.crossOrigin = "anonymous";
    garmentImage.src = image;

    let cancelled = false;

    const draw = () => {
      if (cancelled) return;

      if (!garmentImage.naturalWidth || !garmentImage.naturalHeight) {
        setRenderedMesh(null);
        return;
      }

      const actualMesh = buildGarmentMesh(
        category,
        landmarks!,
        stageWidth,
        stageHeight,
        garmentImage.naturalWidth,
        garmentImage.naturalHeight,
      );

      if (!actualMesh) {
        setRenderedMesh(null);
        return;
      }

      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(stageWidth * pixelRatio);
      canvas.height = Math.round(stageHeight * pixelRatio);
      canvas.style.width = "100%";
      canvas.style.height = "100%";

      const context = canvas.getContext("2d");

      if (!context) {
        setRenderedMesh(null);
        return;
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, stageWidth, stageHeight);

      const success = drawGarmentMesh(
        context,
        garmentImage,
        actualMesh,
      );

      setRenderedMesh(success ? mesh : null);
    };

    if (garmentImage.complete) {
      draw();
    } else {
      garmentImage.onload = draw;
      garmentImage.onerror = () => setRenderedMesh(null);
    }

    return () => {
      cancelled = true;
      garmentImage.onload = null;
      garmentImage.onerror = null;
    };
  }, [
    image,
    category,
    landmarks,
    mesh,
    ready,
    stageWidth,
    stageHeight,
  ]);

  return (
    <>
      <img
        src={image}
        alt={name}
        draggable={false}
        onLoad={() => setLoadedImage(image)}
        onError={() => setLoadedImage(null)}
        className={`pointer-events-none h-full w-full object-contain ${
          mesh && renderedMesh === mesh ? "hidden" : ""
        }`}
      />

      {mesh && (
        <canvas
          ref={canvasRef}
          aria-label={`${name} fitted to model pose`}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}
    </>
  );
}

