type MediaPipeLandmark = {
  x: number;
  y: number;
  visibility?: number;
};

type PoseLandmarkerInstance = {
  detect: (image: HTMLImageElement) => {
    landmarks?: MediaPipeLandmark[][];
  };
};

type MediaPipeVisionModule = {
  FilesetResolver: {
    forVisionTasks: (path: string) => Promise<unknown>;
  };
  PoseLandmarker: {
    createFromOptions: (
      vision: unknown,
      options: {
        baseOptions: {
          modelAssetPath: string;
          delegate: "CPU";
        };
        runningMode: "IMAGE";
        numPoses: number;
      },
    ) => Promise<PoseLandmarkerInstance>;
  };
};

export type DetectedPoseLandmark = {
  x: number;
  y: number;
  visibility?: number;
};

let landmarkerPromise: Promise<PoseLandmarkerInstance> | null = null;

async function createPoseLandmarker() {
  const version = "1.4.0";

  const bundleUrl =
    `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${version}/vision_bundle.mjs`;

  const wasmUrl =
    `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${version}/wasm`;

  // @ts-ignore MediaPipe is loaded from its official browser bundle.
  const visionModule = await import(/* @vite-ignore */ bundleUrl) as MediaPipeVisionModule;

  const vision =
    await visionModule.FilesetResolver.forVisionTasks(wasmUrl);

  return visionModule.PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "/models/pose_landmarker_lite.task",
      delegate: "CPU",
    },
    runningMode: "IMAGE",
    numPoses: 1,
  });
}

export async function detectModelPose(
  image: HTMLImageElement,
): Promise<DetectedPoseLandmark[] | null> {
  if (!image.complete || !image.naturalWidth || !image.naturalHeight) {
    return null;
  }

  landmarkerPromise ??= createPoseLandmarker();

  try {
    const detector = await landmarkerPromise;
    const result = detector.detect(image);
    const landmarks = result.landmarks?.[0];

    if (!landmarks?.length) return null;

    return landmarks.map((point) => ({
      x: point.x,
      y: point.y,
      visibility: point.visibility,
    }));
  } catch (error) {
    landmarkerPromise = null;
    throw error;
  }
}
