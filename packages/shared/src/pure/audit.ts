/** World bounds, silhouette comparison and bitmap revisions. */
import type { Bounds3, Vec3 } from "./vec.js";
import { boundsOfPoints, boxCorners, geometricVolume, rotatePoint } from "./vec.js";

export type ElementSnapshot = {
  uuid: string;
  name: string;
  type: "group" | "cube";
  parent: string | null;
  origin: Vec3;
  rotation: Vec3;
  from?: Vec3;
  to?: Vec3;
  inflate?: number;
  stretch?: Vec3;
  visibility?: boolean;
  meshScale?: Vec3;
};

function parentChain(element: ElementSnapshot, byUuid: Map<string, ElementSnapshot>): ElementSnapshot[] {
  const out: ElementSnapshot[] = [];
  let parent = element.parent ? byUuid.get(element.parent) : undefined;
  let guard = 0;
  while (parent && guard < 512) {
    out.push(parent);
    parent = parent.parent ? byUuid.get(parent.parent) : undefined;
    guard += 1;
  }
  return out;
}

/** 立方体世界包围盒(考虑自身与父级旋转/inflate) */
export function worldBounds(element: ElementSnapshot, byUuid: Map<string, ElementSnapshot>): Bounds3 {
  if (!element.from || !element.to) {
    const p = element.origin;
    return { min: [...p] as Vec3, max: [...p] as Vec3 };
  }
  const parents = parentChain(element, byUuid);
  const corners = boxCorners(element).map((point) => {
    let next = rotatePoint(point, element.origin, element.rotation);
    for (const group of parents) {
      next = rotatePoint(next, group.origin, group.rotation);
    }
    return next;
  });
  return boundsOfPoints(corners);
}

export function measureModel(
  elements: ElementSnapshot[],
  refs?: string[],
): {
  bounds: { min: Vec3; max: Vec3; size: Vec3; center: Vec3 };
  cubes: number;
  total_volume: number;
  elements: Array<Record<string, unknown>>;
} {
  const byUuid = new Map(elements.map((e) => [e.uuid, e]));
  const byName = new Map(elements.map((e) => [e.name, e]));
  const selected = refs?.length
    ? (refs.map((ref) => byUuid.get(ref) ?? byName.get(ref)).filter(Boolean) as ElementSnapshot[])
    : elements.filter((e) => e.type === "cube");

  const descendants = (root: ElementSnapshot): ElementSnapshot[] => {
    if (root.type === "cube") return [root];
    const out: ElementSnapshot[] = [];
    const visit = (node: ElementSnapshot) => {
      for (const child of elements) {
        if (child.parent === node.uuid) {
          if (child.type === "cube") out.push(child);
          else visit(child);
        }
      }
    };
    visit(root);
    return out;
  };

  const rows = selected.map((element) => {
    const cubes = descendants(element);
    const boxes = cubes.map((cube) => worldBounds(cube, byUuid));
    const min = boxes.length
      ? ([0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.min[i]))) as Vec3)
      : element.origin;
    const max = boxes.length
      ? ([0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.max[i]))) as Vec3)
      : element.origin;
    return {
      ref: element.uuid,
      name: element.name,
      type: element.type,
      cubes: cubes.length,
      min,
      max,
      size: min.map((v, i) => max[i] - v),
      center: min.map((v, i) => (v + max[i]) / 2),
      volume: cubes.reduce((sum, cube) => sum + geometricVolume(cube), 0),
    };
  });

  const boxes = rows.filter((row) => row.cubes > 0);
  const min = [0, 1, 2].map((i) =>
    boxes.length ? Math.min(...boxes.map((row) => (row.min as number[])[i])) : 0,
  ) as Vec3;
  const max = [0, 1, 2].map((i) =>
    boxes.length ? Math.max(...boxes.map((row) => (row.max as number[])[i])) : 0,
  ) as Vec3;
  const unique = new Set(selected.flatMap((el) => descendants(el).map((c) => c.uuid)));
  return {
    bounds: {
      min,
      max,
      size: min.map((v, i) => max[i] - v) as Vec3,
      center: min.map((v, i) => (v + max[i]) / 2) as Vec3,
    },
    cubes: unique.size,
    total_volume: elements
      .filter((e) => unique.has(e.uuid))
      .reduce((sum, cube) => sum + geometricVolume(cube), 0),
    elements: rows,
  };
}

export type Silhouette = {
  width: number;
  height: number;
  /** alpha > threshold 的像素 */
  mask: Uint8Array;
};

/** 从 RGBA 像素构造轮廓掩码(纯) */
export function silhouetteFromRgba(
  data: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  alphaThreshold = 8,
  luminanceThreshold = 245,
): Silhouette {
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    const alpha = data[i * 4 + 3];
    const luminance = data[i * 4] * 0.2126 + data[i * 4 + 1] * 0.7152 + data[i * 4 + 2] * 0.0722;
    mask[i] = alpha > alphaThreshold && luminance < luminanceThreshold ? 1 : 0;
  }
  return { width, height, mask };
}

export function silhouetteBounds(s: Silhouette): [number, number, number, number] {
  let minX = s.width;
  let minY = s.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < s.height; y += 1)
    for (let x = 0; x < s.width; x += 1) {
      if (!s.mask[y * s.width + x]) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  return maxX < 0 ? [0, 0, 0, 0] : [minX, minY, maxX + 1, maxY + 1];
}

/**
 * 轮廓 IoU 对比 —— 把"像不像参考图"变成可测量的数字。
 * 两侧都裁剪到各自轮廓包围盒并归一化,消除取景差异。
 */
export function compareSilhouettes(
  model: Silhouette,
  reference: Silhouette,
  gridSize = 64,
): {
  match_percent: number;
  aspect_delta_pct: number;
  ref_only_pct: number;
  model_only_pct: number;
  grid_size: number;
  /** 归一化后的掩码(0/1),便于生成对比图 */
  model_mask: Uint8Array;
  reference_mask: Uint8Array;
} {
  const normalize = (s: Silhouette): Uint8Array => {
    const [minX, minY, maxX, maxY] = silhouetteBounds(s);
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);
    const out = new Uint8Array(gridSize * gridSize);
    for (let gy = 0; gy < gridSize; gy += 1) {
      for (let gx = 0; gx < gridSize; gx += 1) {
        const sx = Math.min(s.width - 1, minX + Math.floor((gx / gridSize) * w));
        const sy = Math.min(s.height - 1, minY + Math.floor((gy / gridSize) * h));
        out[gy * gridSize + gx] = s.mask[sy * s.width + sx] ?? 0;
      }
    }
    return out;
  };
  const a = normalize(model);
  const b = normalize(reference);
  let inter = 0;
  let union = 0;
  let refOnly = 0;
  let modelOnly = 0;
  for (let i = 0; i < a.length; i += 1) {
    const inA = a[i] === 1;
    const inB = b[i] === 1;
    if (inA && inB) inter += 1;
    if (inA || inB) union += 1;
    if (!inA && inB) refOnly += 1;
    if (inA && !inB) modelOnly += 1;
  }
  const match = union ? (inter / union) * 100 : 0;
  const boundsOf = (s: Silhouette) => {
    const [minX, minY, maxX, maxY] = silhouetteBounds(s);
    return { w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
  };
  const mb = boundsOf(model);
  const rb = boundsOf(reference);
  const aspectDelta = ((mb.w / mb.h - rb.w / rb.h) / (rb.w / rb.h)) * 100;
  const refArea = Math.max(1, refOnly + inter);
  const modelArea = Math.max(1, modelOnly + inter);
  return {
    match_percent: Number(match.toFixed(1)),
    aspect_delta_pct: Number(aspectDelta.toFixed(1)),
    ref_only_pct: Number(((refOnly / refArea) * 100).toFixed(1)),
    model_only_pct: Number(((modelOnly / modelArea) * 100).toFixed(1)),
    grid_size: gridSize,
    model_mask: a,
    reference_mask: b,
  };
}

/** FNV-1a 32 位哈希 —— 纹理 revision token(乐观并发) */
export function revisionFromPixels(
  data: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): string {
  let hash = 0x811c9dc5;
  for (const value of data) {
    hash ^= value;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  for (const value of [width & 255, width >>> 8, height & 255, height >>> 8]) {
    hash ^= value;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `fnv1a32:${hash.toString(16).padStart(8, "0")}`;
}
