
import { useEffect, useMemo, useState, type RefObject } from "react";
import { detectModelPose } from "@/lib/style-pose-detector";
import type { PoseLandmarks } from "@/lib/style-tryon-engine";

type StageSize = {
  width: number;
  height: number;
};

type ImageSize = {
  width: number;
  height: number;
};

type PoseStatus = "loading" | "ready" | "unavailable" | "error";

export function useStyleModelPose(
  modelImage: string,
  stageRef: RefObject<HTMLDivElement | null>,
) {
  const [stageSize, setStageSize] = useState<StageSize>({
    width: 0,
    height: 0,
  });

  const [imageSize, setImageSize] = useState<ImageSize | null>(null);
  const [rawLandmarks, setRawLandmarks] = useState<PoseLandmarks | null>(null);
  const [status, setStatus] = useState<PoseStatus>("loading");

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateSize = () => {
      setStageSize({
        width: stage.clientWidth,
        height: stage.clientHeight,
      });
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(stage);

    return () => observer.disconnect();
  }, [stageRef]);

  useEffect(() => {
    let cancelled = false;

    setStatus("loading");
    setRawLandmarks(null);
    setImageSize(null);

    const image = new Image();

    image.onload = async () => {
      if (cancelled) return;

      setImageSize({
        width: image.naturalWidth,
        height: image.naturalHeight,
      });

      try {
        const detected = await detectModelPose(image);

        if (cancelled) return;

        if (!detected) {
          setStatus("unavailable");
          return;
        }

        setRawLandmarks(detected);
        setStatus("ready");
      } catch (error) {
        console.error("Model pose detection failed:", error);

        if (!cancelled) {
          setStatus("error");
        }
      }
    };

    image.onerror = () => {
      if (!cancelled) {
        setStatus("error");
      }
    };

    image.src = modelImage;

    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, [modelImage]);

  const landmarks = useMemo(() => {
    if (
      !rawLandmarks ||
      !imageSize ||
      stageSize.width <= 0 ||
      stageSize.height <= 0
    ) {
      return null;
    }

    // Match the centered object-cover behavior of the model image.
    const scale = Math.max(
      stageSize.width / imageSize.width,
      stageSize.height / imageSize.height,
    );

    const renderedWidth = imageSize.width * scale;
    const renderedHeight = imageSize.height * scale;

    const offsetX = (stageSize.width - renderedWidth) / 2;
    const offsetY = (stageSize.height - renderedHeight) / 2;

    return rawLandmarks.map((point) => {
      if (!point) return undefined;

      const pixelX = point.x * imageSize.width * scale + offsetX;
      const pixelY = point.y * imageSize.height * scale + offsetY;

      return {
        x: pixelX / stageSize.width,
        y: pixelY / stageSize.height,
        visibility: point.visibility,
      };
    });
  }, [rawLandmarks, imageSize, stageSize]);

  return {
    landmarks,
    stageWidth: stageSize.width,
    stageHeight: stageSize.height,
    poseStatus: status,
  };
}
