import { useEffect, useRef, useState } from "react";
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
  const imageRef = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = imageRef.current;
    if (!element) return;

    if (element.complete && element.naturalWidth > 0) {
      setReady(true);
      return;
    }

    const handleLoad = () => setReady(true);
    const handleError = () => setReady(false);

    element.addEventListener("load", handleLoad);
    element.addEventListener("error", handleError);

    return () => {
      element.removeEventListener("load", handleLoad);
      element.removeEventListener("error", handleError);
    };
  }, [image]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const garmentImage = imageRef.current;

    if (
      !canvas ||
      !garmentImage ||
      !ready ||
      !landmarks ||
      !stageWidth ||
      !stageHeight
    ) {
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

    if (!mesh) return;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stageWidth * pixelRatio);
    canvas.height = Math.round(stageHeight * pixelRatio);
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    const context = canvas.getContext("2d");
    if (!context) return;

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    drawGarmentMesh(context, garmentImage, mesh);
  }, [category, landmarks, ready, stageWidth, stageHeight]);

  const canMesh = Boolean(landmarks && stageWidth > 0 && stageHeight > 0);

  return (
    <>
      <img
        ref={imageRef}
        src={image}
        alt={name}
        draggable={false}
        className={`pointer-events-none h-full w-full object-contain ${
          canMesh && ready ? "hidden" : ""
        }`}
      />
      {canMesh && ready && (
        <canvas
          ref={canvasRef}
          aria-label={`${name} fitted to model pose`}
          className="pointer-events-none absolute inset-0"
        />
      )}
    </>
  );
}
