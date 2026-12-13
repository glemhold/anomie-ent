
export type TryOnCategory = "Tops" | "Bottoms";

export type PoseLandmark = {
  x: number;
  y: number;
  visibility?: number;
};

export type MeshPoint = {
  x: number;
  y: number;
};

export type MeshTriangle = {
  source: [MeshPoint, MeshPoint, MeshPoint];
  target: [MeshPoint, MeshPoint, MeshPoint];
};

export type GarmentMesh = {
  width: number;
  height: number;
  columns: number;
  rows: number;
  triangles: MeshTriangle[];
};

export type PoseLandmarks = readonly (PoseLandmark | undefined)[];

const LANDMARK = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const;

function getPoint(
  landmarks: PoseLandmarks,
  index: number,
  width: number,
  height: number,
): MeshPoint | null {
  const point = landmarks[index];

  if (
    !point ||
    (point.visibility !== undefined && point.visibility < 0.45) ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y)
  ) {
    return null;
  }

  return {
    x: Math.max(0, Math.min(width, point.x * width)),
    y: Math.max(0, Math.min(height, point.y * height)),
  };
}

function mix(a: MeshPoint, b: MeshPoint, amount: number): MeshPoint {
  return {
    x: a.x + (b.x - a.x) * amount,
    y: a.y + (b.y - a.y) * amount,
  };
}

function bilerp(
  topLeft: MeshPoint,
  topRight: MeshPoint,
  bottomRight: MeshPoint,
  bottomLeft: MeshPoint,
  u: number,
  v: number,
): MeshPoint {
  return mix(
    mix(topLeft, topRight, u),
    mix(bottomLeft, bottomRight, u),
    v,
  );
}

export function buildGarmentMesh(
  category: TryOnCategory,
  landmarks: PoseLandmarks,
  stageWidth: number,
  stageHeight: number,
  sourceWidth: number,
  sourceHeight: number,
): GarmentMesh | null {
  if (
    stageWidth <= 0 ||
    stageHeight <= 0 ||
    sourceWidth <= 0 ||
    sourceHeight <= 0
  ) {
    return null;
  }

  const leftHip = getPoint(landmarks, LANDMARK.leftHip, stageWidth, stageHeight);
  const rightHip = getPoint(landmarks, LANDMARK.rightHip, stageWidth, stageHeight);

  if (!leftHip || !rightHip) return null;

  let topLeft: MeshPoint;
  let topRight: MeshPoint;
  let bottomRight: MeshPoint;
  let bottomLeft: MeshPoint;
  let middleLeft: MeshPoint | null = null;
  let middleRight: MeshPoint | null = null;

  if (category === "Tops") {
    const leftShoulder = getPoint(
      landmarks, LANDMARK.leftShoulder, stageWidth, stageHeight,
    );
    const rightShoulder = getPoint(
      landmarks, LANDMARK.rightShoulder, stageWidth, stageHeight,
    );

    if (!leftShoulder || !rightShoulder) return null;

    topLeft = leftShoulder;
    topRight = rightShoulder;
    bottomRight = rightHip;
    bottomLeft = leftHip;
  } else {
    const leftAnkle = getPoint(
      landmarks, LANDMARK.leftAnkle, stageWidth, stageHeight,
    );
    const rightAnkle = getPoint(
      landmarks, LANDMARK.rightAnkle, stageWidth, stageHeight,
    );
    const leftKnee = getPoint(
      landmarks, LANDMARK.leftKnee, stageWidth, stageHeight,
    );
    const rightKnee = getPoint(
      landmarks, LANDMARK.rightKnee, stageWidth, stageHeight,
    );

    if (!leftAnkle || !rightAnkle) return null;

    topLeft = leftHip;
    topRight = rightHip;
    bottomRight = rightAnkle;
    bottomLeft = leftAnkle;
    middleLeft = leftKnee;
    middleRight = rightKnee;
  }

  const grid: MeshPoint[][] = [];

  for (let row = 0; row < 3; row += 1) {
    const line: MeshPoint[] = [];

    for (let column = 0; column < 3; column += 1) {
      const u = column / 2;
      const v = row / 2;

      let point = bilerp(
        topLeft, topRight, bottomRight, bottomLeft, u, v,
      );

      if (row === 1 && middleLeft && middleRight) {
        point = mix(middleLeft, middleRight, u);
      }

      line.push(point);
    }

    grid.push(line);
  }

  const triangles: MeshTriangle[] = [];

  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column < 2; column += 1) {
      const u0 = column / 2;
      const u1 = (column + 1) / 2;
      const v0 = row / 2;
      const v1 = (row + 1) / 2;

      const s00 = { x: u0 * sourceWidth, y: v0 * sourceHeight };
      const s10 = { x: u1 * sourceWidth, y: v0 * sourceHeight };
      const s01 = { x: u0 * sourceWidth, y: v1 * sourceHeight };
      const s11 = { x: u1 * sourceWidth, y: v1 * sourceHeight };

      const d00 = grid[row][column];
      const d10 = grid[row][column + 1];
      const d01 = grid[row + 1][column];
      const d11 = grid[row + 1][column + 1];

      triangles.push(
        { source: [s00, s10, s11], target: [d00, d10, d11] },
        { source: [s00, s11, s01], target: [d00, d11, d01] },
      );
    }
  }

  return {
    width: stageWidth,
    height: stageHeight,
    columns: 3,
    rows: 3,
    triangles,
  };
}
