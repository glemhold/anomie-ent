
import { mkdir, access, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const publicDir = path.join(root, "public");
const modelsDir = path.join(publicDir, "models");
const wasmSource = path.join(
  root,
  "node_modules",
  "@litertjs",
  "core",
  "wasm"
);
const wasmDestination = path.join(publicDir, "litert-wasm");

const models = [
  {
    name: "selfie_segmenter.tflite",
    url: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite",
  },
  {
    name: "selfie_segmenter_landscape.tflite",
    url: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/1/selfie_segmenter_landscape.tflite",
  },
  {
    name: "movenet_singlepose_lightning.tflite",
    url: "https://tfhub.dev/google/lite-model/movenet/singlepose/lightning/tflite/float16/4?lite-format=tflite",
  },
];

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function downloadModel(model) {
  const destination = path.join(modelsDir, model.name);

  if (await exists(destination)) {
    console.log(`Model already exists: ${model.name}`);
    return;
  }

  console.log(`Downloading ${model.name}...`);

  const response = await fetch(model.url, {
    redirect: "follow",
  });

  if (!response.ok) {
    throw new Error(
      `Failed to download ${model.name}: HTTP ${response.status}`
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  if (buffer.length < 1000) {
    throw new Error(`Downloaded model appears invalid: ${model.name}`);
  }

  const { writeFile } = await import("node:fs/promises");
  await writeFile(destination, buffer);

  console.log(`Downloaded ${model.name}`);
}

async function prepareAssets() {
  await mkdir(modelsDir, { recursive: true });

  if (!(await exists(wasmSource))) {
    throw new Error(
      "LiteRT WASM files were not found. Install dependencies before running this script."
    );
  }

  await mkdir(wasmDestination, { recursive: true });

  const { cp } = await import("node:fs/promises");
  await cp(wasmSource, wasmDestination, {
    recursive: true,
    force: true,
  });

  console.log("LiteRT WASM runtime copied.");

  for (const model of models) {
    await downloadModel(model);
  }

  console.log("ANOMIE try-on assets are ready.");
}

prepareAssets().catch((error) => {
  console.error("Try-on asset preparation failed:", error);
  process.exitCode = 1;
});
