/** All dimensions here are local to the cube. Projection, zoom and the
 * display slot have no bearing on texel density. */
import { FACE_NAMES, type FaceName } from "./uv.js";
import type { ElementSnapshot } from "./audit.js";
import { localCenter, signedExtent, rotatePoint, type Vec2, type Vec3 } from "./vec.js";

export type FaceData = {
  uv: number[];
  rotation?: number;
  enabled?: boolean;
  texture: string | null | false;
};
export type SurfaceNode = ElementSnapshot & { faces?: Partial<Record<FaceName, FaceData>> };
export type Sheet = {
  id: string;
  width: number;
  height: number;
  uvWidth: number;
  uvHeight: number;
  frames: number;
  frame: number;
  pixels?: () => ArrayLike<number> | undefined;
};
export type DensityOptions = {
  refs?: string[];
  expected?: number;
  tolerance?: number;
  sample?: boolean;
  seams?: boolean;
  include_hidden?: boolean;
  detail?: "summary" | "issues" | "all";
  offset?: number;
  limit?: number;
};
type Sample = "solid" | "transparent" | "patterned" | "unknown";
type Row = {
  cube: string;
  uuid: string;
  face: FaceName;
  texture: string | false;
  frame: number | null;
  size: Vec2;
  pixel_span: Vec2 | null;
  density: Vec2 | null;
  sample: Sample;
  relative_error: Vec2 | null;
  max_grid_offset: number | null;
  flags: string[];
};
const eps = 1e-6;
const round = (n: number) => Math.round(n * 1e6) / 1e6;
const pair = (a: number, b: number): Vec2 => [round(a), round(b)];
const vector = (fn: (i: number) => number): Vec3 => [fn(0), fn(1), fn(2)];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: Vec3, b: Vec3) => vector((i) => a[i] - b[i]);
const fraction = (x: number) => Math.abs(x - Math.round(x));

/** Signed local u, v and outward axis (1 = x, 2 = y, 3 = z). */
const axes: Record<FaceName, [number, number, number]> = {
  north: [-1, -2, -3],
  south: [1, -2, 3],
  west: [3, -2, -1],
  east: [-3, -2, 1],
  up: [1, 3, 2],
  down: [1, -3, -2],
};
const index = (axis: number) => Math.abs(axis) - 1;
export function faceSize(cube: ElementSnapshot, face: FaceName): Vec2 {
  const d = signedExtent(cube);
  return [Math.abs(d[index(axes[face][0])]), Math.abs(d[index(axes[face][1])])];
}
export function atlasUv(uv: number[], tex: Sheet) {
  const x = tex.width / tex.uvWidth,
    h = tex.height / tex.frames,
    y = h / tex.uvHeight;
  return [uv[0] * x, uv[1] * y + h * tex.frame, uv[2] * x, uv[3] * y + h * tex.frame];
}

function classify(tex: Sheet, uv: number[], budget: { remaining: number }): Sample {
  const x0 = Math.floor(Math.min(uv[0], uv[2]) + eps),
    x1 = Math.ceil(Math.max(uv[0], uv[2]) - eps);
  const y0 = Math.floor(Math.min(uv[1], uv[3]) + eps),
    y1 = Math.ceil(Math.max(uv[1], uv[3]) - eps);
  if (x1 <= x0 || y1 <= y0 || x0 < 0 || y0 < 0 || x1 > tex.width || y1 > tex.height || budget.remaining <= 0)
    return "unknown";
  const data = tex.pixels?.();
  if (!data || data.length < tex.width * tex.height * 4) return "unknown";
  let first = -1;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      if (--budget.remaining < 0) return "unknown";
      const i = (y * tex.width + x) * 4;
      // RGB in fully transparent texels is not a visible pattern.
      const rgba = data[i + 3] ? data[i] * 16777216 + data[i + 1] * 65536 + data[i + 2] * 256 + data[i + 3] : 0;
      if (first < 0) first = rgba;
      else if (first !== rgba) return "patterned";
    }
  return first === 0 ? "transparent" : "solid";
}

type Plane = { row: Row; p: Vec3; n: Vec3; tangents: [Vec3, Vec3]; starts: Vec2; slopes: Vec2 };
function plane(
  cube: SurfaceNode,
  row: Row,
  uv: number[],
  turn: number,
  nodes: Map<string, SurfaceNode>,
): Plane {
  const [u, v, w] = axes[row.face],
    d = signedExtent(cube);
  const p = localCenter(cube);
  for (const a of [u, v, w]) p[index(a)] += d[index(a)] * Math.sign(a) * (a === w ? 0.5 : -0.5);
  const direction = (a: number) => vector((i) => (i === index(a) ? Math.sign(a) * (d[i] < 0 ? -1 : 1) : 0));
  const tangents: [Vec3, Vec3] = [direction(u), direction(v)];
  let n = direction(w),
    origin = p;
  let node: SurfaceNode | undefined = cube;
  for (let k = 0; node && k < 512; k++) {
    origin = rotatePoint(origin, node.origin, node.rotation);
    n = rotatePoint(n, [0, 0, 0], node.rotation);
    for (let j = 0; j < 2; j++) tangents[j] = rotatePoint(tangents[j], [0, 0, 0], node.rotation);
    node = node.parent ? nodes.get(node.parent) : undefined;
  }
  const [a, b, c, e] = uv;
  const [s, t, l, r] =
    turn === 90 ? [e, a, b, c] : turn === 180 ? [c, e, a, b] : turn === 270 ? [b, c, e, a] : [a, b, c, e];
  return {
    row,
    p: origin,
    n,
    tangents,
    starts: [s, t],
    slopes: [(l - s) / row.size[0], (r - t) / row.size[1]],
  };
}

/** Compare the fractional pixel phase along a shared coplanar edge. Repeated
 * islands, flipped UVs and whole-pixel offsets do not by themselves cause seams. */
function seamPhase(a: Plane, b: Plane, tolerance: number) {
  if (a.row.uuid === b.row.uuid || dot(a.n, b.n) < 1 - eps) return;
  const delta = sub(b.p, a.p);
  if (Math.abs(dot(delta, a.n)) > eps) return;
  for (let along = 0; along < 2; along++) {
    const across = 1 - along;
    const j = Math.abs(dot(b.tangents[0], a.tangents[along])) > 1 - eps ? 0 : 1;
    const sign = dot(b.tangents[j], a.tangents[along]);
    if (Math.abs(sign) < 1 - eps) continue;
    const start = dot(delta, a.tangents[across]);
    const end = start + dot(b.tangents[1 - j], a.tangents[across]) * b.row.size[1 - j];
    if (Math.abs(Math.max(start, end)) > eps && Math.abs(Math.min(start, end) - a.row.size[across]) > eps)
      continue;
    const lo = dot(delta, a.tangents[along]),
      hi = lo + sign * b.row.size[j];
    const x = Math.max(0, Math.min(lo, hi));
    if (Math.min(a.row.size[along], Math.max(lo, hi)) - x < eps) continue;
    const da = Math.abs(a.slopes[along]),
      db = Math.abs(b.slopes[j]);
    if (Math.abs(da - db) > Math.max(da, db) * tolerance + eps) continue;
    const pa = Math.sign(a.slopes[along]) * a.starts[along] + x * da;
    const pb = Math.sign(sign * b.slopes[j]) * b.starts[j] + (x - lo) * db;
    const diff = fraction(pa - pb);
    // 5-decimal saved coordinates can shift an otherwise continuous edge by a few millionths.
    if (diff > 1e-4)
      return { a: [a.row.uuid, a.row.face], b: [b.row.uuid, b.row.face], offset_texels: round(diff) };
  }
}

/** Rank the area near each observed density, so float round-off or
 * a set of individually rounded UVs cannot split the main size into many
 * smaller bins. Return an observed weighted median, not a fabricated mean. */
function dominantDensity(distribution: [number, number][], tolerance: number) {
  if (!distribution.length) return null;
  const ordered = [...distribution].sort((a, b) => a[0] - b[0]);
  const weights = [0];
  for (const [, area] of ordered) weights.push(weights[weights.length - 1] + area);
  let l = 0,
    r = 0,
    best = 0,
    from = 0,
    to = 0,
    center = 0,
    ambiguous = false;
  for (const [d] of ordered) {
    while (l < ordered.length && ordered[l][0] < d * (1 - tolerance) - eps) l++;
    while (r < ordered.length && ordered[r][0] <= d * (1 + tolerance) + eps) r++;
    const area = weights[r] - weights[l];
    if (area > best + Number.EPSILON * Math.max(1, best) * 16) {
      best = area;
      from = l;
      to = r;
      center = d;
      ambiguous = false;
    } else if (
      Math.abs(area - best) <= Number.EPSILON * Math.max(1, best) * 16 &&
      d - center > center * tolerance + eps
    ) {
      ambiguous = true;
    }
  }
  if (ambiguous || !best) return null;
  for (let i = from; i < to; i++)
    if (weights[i + 1] - weights[from] >= best / 2) {
      const median = ordered[i][0];
      // Within 10 ppm use the strongest observed value to avoid reporting
      // rounding noise in the baseline. Raw per-face densities remain available.
      const nearest = distribution.find(([d]) => Math.abs(d - median) <= median * Math.min(tolerance, 1e-5));
      return nearest?.[0] ?? median;
    }
  return center;
}

/** Sweep rectangular world bounds before comparing fractional phase. The
 * narrow test still uses the oriented face frames, not projected sizes. */
function scanSeams(planes: Plane[], tolerance: number) {
  const seams: NonNullable<ReturnType<typeof seamPhase>>[] = [];
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity],
    total = [0, 0, 0];
  const boxes = planes.map((plane) => {
    const lo: Vec3 = [...plane.p],
      hi: Vec3 = [...plane.p];
    for (let i = 0; i < 3; i++) {
      for (let a = 0; a < 2; a++) {
        const d = plane.tangents[a][i] * plane.row.size[a];
        lo[i] += Math.min(0, d);
        hi[i] += Math.max(0, d);
      }
      min[i] = Math.min(min[i], lo[i]);
      max[i] = Math.max(max[i], hi[i]);
      total[i] += hi[i] - lo[i];
    }
    return { lo, hi, plane };
  });
  const score = (i: number) => (max[i] - min[i]) / (total[i] + eps);
  const axis = [0, 1, 2].sort((a, b) => score(b) - score(a))[0];
  boxes.sort((a, b) => a.lo[axis] - b.lo[axis]);
  let comparisons = 0,
    candidates = 0;
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length && boxes[j].lo[axis] <= a.hi[axis] + eps; j++) {
      if (++candidates > 4000000) return { seams, seam_scan_truncated: true };
      const b = boxes[j];
      if (a.lo.some((x, k) => b.hi[k] + eps < x || a.hi[k] + eps < b.lo[k])) continue;
      if (++comparisons > 500000 || seams.length >= 500) return { seams, seam_scan_truncated: true };
      const match = seamPhase(a.plane, b.plane, tolerance);
      if (match) seams.push(match);
    }
  }
  return { seams, seam_scan_truncated: false };
}

export function analyzeTexelDensity(elements: SurfaceNode[], sheets: Sheet[], options: DensityOptions = {}) {
  const nodes = new Map(elements.map((e) => [e.uuid, e]));
  const textures = new Map(sheets.map((t) => [t.id, t]));
  const refs = new Set(options.refs ?? []);
  const rows: Row[] = [],
    planes: Plane[] = [];
  const areas = new Map<number, number>();
  const sampled = new Map<string, Sample>();
  const budget = { remaining: 32 * 1024 * 1024 };
  const tolerance = options.tolerance ?? 0.05;
  const skipped = { hidden: 0, disabled: 0, degenerate: 0 };
  for (const cube of elements) {
    if (cube.type !== "cube") continue;
    let hidden = false,
      selected = refs.size === 0,
      parent: SurfaceNode | undefined = cube;
    for (let k = 0; parent && k < 512; k++) {
      if (parent.visibility === false) hidden = true;
      if (refs.has(parent.uuid) || (!nodes.has(parent.name) && refs.has(parent.name))) selected = true;
      parent = parent.parent ? nodes.get(parent.parent) : undefined;
    }
    if (!selected) continue;
    if (hidden && !options.include_hidden) {
      skipped.hidden++;
      continue;
    }
    for (const face of FACE_NAMES) {
      const f = cube.faces?.[face];
      if (!f || f.texture === null || f.enabled === false) {
        skipped.disabled++;
        continue;
      }
      const size = faceSize(cube, face);
      if (Math.min(...size) <= eps) {
        skipped.degenerate++;
        continue;
      }
      const sheet = f.texture && textures.get(f.texture);
      const row: Row = {
        cube: cube.name,
        uuid: cube.uuid,
        face,
        texture: f.texture,
        frame: null,
        size,
        pixel_span: null,
        density: null,
        relative_error: null,
        max_grid_offset: null,
        sample: "unknown",
        flags: [],
      };
      rows.push(row);
      if (
        !sheet ||
        !(sheet.uvWidth > 0 && sheet.uvHeight > 0 && sheet.width > 0 && sheet.height > 0 && sheet.frames > 0)
      ) {
        row.flags.push("missing_texture");
        continue;
      }
      if (!f.uv || f.uv.length !== 4 || !f.uv.every(Number.isFinite)) {
        row.flags.push("invalid_uv");
        continue;
      }
      const turn = f.rotation ?? 0;
      if (![0, 90, 180, 270].includes(turn)) {
        row.flags.push("invalid_rotation");
        continue;
      }
      const uv = atlasUv(f.uv, sheet);
      row.frame = sheet.frame;
      const w = Math.abs(uv[2] - uv[0]),
        h = Math.abs(uv[3] - uv[1]);
      const spans = turn % 180 === 0 ? [w, h] : [h, w];
      row.pixel_span = pair(spans[0], spans[1]);
      row.density = pair(spans[0] / size[0], spans[1] / size[1]);
      row.max_grid_offset = round(Math.max(...uv.map(fraction)));
      if (f.uv.some((x, i) => x < -eps || x > (i % 2 ? sheet.uvHeight : sheet.uvWidth) + eps))
        row.flags.push("out_of_bounds");
      if (Math.min(w, h) < eps) row.flags.push("collapsed_uv");
      if (sheet.frame < 0 || sheet.frame >= sheet.frames) row.flags.push("frame_out_of_range");
      if (row.flags.length) continue;
      if (options.sample !== false) {
        const key = sheet.id + ":" + uv.join(",");
        if (!sampled.has(key)) sampled.set(key, classify(sheet, uv, budget));
        row.sample = sampled.get(key)!;
      }
      if (row.sample !== "patterned" && options.sample !== false) continue;
      for (const d of row.density) areas.set(d, (areas.get(d) ?? 0) + (size[0] * size[1]) / 2);
      if (options.seams !== false) planes.push(plane(cube, row, uv, turn, nodes));
    }
  }
  const distribution = [...areas].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const dominant = dominantDensity(distribution, tolerance);
  const baseline = options.expected ?? dominant;
  for (const row of rows) {
    if (!row.density || (row.sample !== "patterned" && options.sample !== false) || row.flags.length) continue;
    const [a, b] = row.density;
    if (baseline) {
      row.relative_error = pair(a / baseline - 1, b / baseline - 1);
      if (row.relative_error.some((v) => Math.abs(v) > tolerance + eps)) row.flags.push("density_deviation");
    }
    if (Math.abs(a - b) > Math.max(a, b) * tolerance + eps) row.flags.push("anisotropic");
  }
  const scan = scanSeams(planes, tolerance);
  const counts: Record<string, number> = { patterned: 0, solid: 0, transparent: 0, unknown: 0 };
  for (const r of rows) counts[r.sample]++;
  const issues = rows.filter((r) => r.flags.length);
  const chosen = options.detail === "issues" ? issues : options.detail === "summary" ? [] : rows;
  const start = options.offset ?? 0,
    end = start + (options.limit ?? 120);
  return {
    unit: "texels_per_model_unit",
    dominant_density: dominant,
    expected_density: baseline,
    basis: options.sample === false ? "geometry" : "patterned_area",
    tolerance,
    distribution: distribution.slice(0, 32).map(([density, area]) => ({ density, area: round(area) })),
    summary: {
      faces: rows.length,
      issues: issues.length,
      fractional_boundaries: rows.filter((r) => (r.max_grid_offset ?? 0) > eps).length,
      counts,
      skipped,
      sample_budget_exhausted: budget.remaining <= 0,
    },
    ...scan,
    faces: chosen.slice(start, end),
    next_offset: end < chosen.length ? end : null,
  };
}
