
import type { GarmentMesh, MeshPoint } from "@/lib/style-tryon-engine";

function getAffineTransform(
  source: [MeshPoint, MeshPoint, MeshPoint],
  target: [MeshPoint, MeshPoint, MeshPoint],
) {
  const [s0, s1, s2] = source;
  const [t0, t1, t2] = target;

  const denominator =
    s0.x * (s1.y - s2.y) +
    s1.x * (s2.y - s0.y) +
    s2.x * (s0.y - s1.y);

  if (Math.abs(denominator) < 0.0001) return null;

  const a =
    (t0.x * (s1.y - s2.y) +
      t1.x * (s2.y - s0.y) +
      t2.x * (s0.y - s1.y)) / denominator;

  const c =
    (t0.x * (s2.x - s1.x) +
      t1.x * (s0.x - s2.x) +
      t2.x * (s1.x - s0.x)) / denominator;

  const e =
    (t0.x * (s1.x * s2.y - s2.x * s1.y) +
      t1.x * (s2.x * s0.y - s0.x * s2.y) +
      t2.x * (s0.x * s1.y - s1.x * s0.y)) / denominator;

  const b =
    (t0.y * (s1.y - s2.y) +
      t1.y * (s2.y - s0.y) +
      t2.y * (s0.y - s1.y)) / denominator;

  const d =
    (t0.y * (s2.x - s1.x) +
      t1.y * (s0.x - s2.x) +
      t2.y * (s1.x - s0.x)) / denominator;

  const f =
    (t0.y * (s1.x * s2.y - s2.x * s1.y) +
      t1.y * (s2.x * s0.y - s0.x * s2.y) +
      t2.y * (s0.x * s1.y - s1.x * s0.y)) / denominator;

  return { a, b, c, d, e, f };
}

export function drawGarmentMesh(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  mesh: GarmentMesh,
) {
  if (!image.complete || image.naturalWidth === 0 || image.naturalHeight === 0) {
    return false;
  }

  context.save();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  for (const triangle of mesh.triangles) {
    const transform = getAffineTransform(
      triangle.source,
      triangle.target,
    );

    if (!transform) continue;

    const [p0, p1, p2] = triangle.target;

    context.save();
    context.beginPath();
    context.moveTo(p0.x, p0.y);
    context.lineTo(p1.x, p1.y);
    context.lineTo(p2.x, p2.y);
    context.closePath();
    context.clip();

    context.setTransform(
      transform.a,
      transform.b,
      transform.c,
      transform.d,
      transform.e,
      transform.f,
    );

    context.drawImage(image, 0, 0);
    context.restore();
  }

  context.restore();
  return true;
}
