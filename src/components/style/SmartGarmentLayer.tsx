
import { useEffect, useRef } from "react";
import {
  buildGarmentMesh,
  type PoseLandmarks,
} from "@/lib/style-tryon-engine";
import { drawGarmentMesh } from "@/lib/style-tryon-renderer";

type Props = {
  layerId: string;
  image: string;
  name: string;
  category: "Tops" | "Bottoms";
  landmarks: PoseLandmarks | null;
  stageWidth: number;
  stageHeight: number;
  onRenderStateChange?: (layerId: string, rendered: boolean) => void;
};

export function SmartGarmentLayer({
  layerId,
  image,
  name,
  category,
  landmarks,
  stageWidth,
  stageHeight,
  onRenderStateChange,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;

    onRenderStateChange?.(layerId, false);

    if (!canvas || !landmarks || stageWidth <= 0 || stageHeight <= 0) {
      return () => {
        cancelled = true;
      };
    }

    const garmentImage = new Image();
    garmentImage.crossOrigin = "anonymous";

    const draw = () => {
      if (cancelled) return;

      if (!garmentImage.naturalWidth || !garmentImage.naturalHeight) {
        onRenderStateChange?.(layerId, false);
        return;
      }

      const mesh = buildGarmentMesh(
        category,
        landmarks,
        stageWidth,
        stageHeight,
        garmentImage.naturalWidth,
        garmentImage.naturalHeight,
      );

      if (!mesh) {
        onRenderStateChange?.(layerId, false);
        return;
      }

      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(stageWidth * pixelRatio);
      canvas.height = Math.round(stageHeight * pixelRatio);
      canvas.style.width = "100%";
      canvas.style.height = "100%";

      const context = canvas.getContext("2d");

      if (!context) {
        onRenderStateChange?.(layerId, false);
        return;
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, stageWidth, stageHeight);

      const success = drawGarmentMesh(context, garmentImage, mesh);

      if (!cancelled) {
        onRenderStateChange?.(layerId, success);
      }
    };

    garmentImage.onload = draw;
    garmentImage.onerror = () => {
      if (!cancelled) onRenderStateChange?.(layerId, false);
    };
    garmentImage.src = image;

    if (garmentImage.complete && garmentImage.naturalWidth > 0) {
      draw();
    }

    return () => {
      cancelled = true;
      garmentImage.onload = null;
      garmentImage.onerror = null;
    };
  }, [
    layerId,
    image,
    category,
    landmarks,
    stageWidth,
    stageHeight,
    onRenderStateChange,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={`${name} fitted to model pose`}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
