import { FACE_NAMES, type FaceName } from "./uv.js";
import type { Vec3 } from "./vec.js";
import { localCenter, signedExtent, rotatePoint } from "./vec.js";
import { faceSize, type SurfaceNode, type Sheet } from "./density.js";

export const RULES = {
  INVALID_GEOMETRY: "error",
  MISSING_PARENT: "error",
  PARENT_CYCLE: "error",
  INVALID_UV: "error",
  MISSING_TEXTURE: "error",
  INVALID_UV_ROTATION: "error",
  UV_OUT_OF_BOUNDS: "warn",
  COPLANAR: "warn",
  DEGENERATE: "warn",
  UNASSIGNED_FACE: "info",
  UV_SHARED: "info",
  UV_PARTIAL: "info",
  COLLAPSED_UV: "info",
  PLANE: "info",
  INVERTED: "info",
  THIN: "info",
  NESTED: "info",
  OUTLINE_CANDIDATE: "info",
  INTERSECTION: "info",
  EMPTY_GROUP: "info",
} as const;
type Rule = keyof typeof RULES;
type Severity = "error" | "warn" | "info" | "off";
type Profile = "minecraft" | "generic" | "solid";
type Finding = { code: Rule; severity: Severity; uuid: string; name: string; [key: string]: unknown };
type Box = {
  cube: SurfaceNode;
  center: Vec3;
  axes: Vec3[];
  half: Vec3;
  dim: Vec3;
  faces: Set<FaceName>;
  minX: number;
  maxX: number;
};
type Island = { cube: SurfaceNode; face: FaceName; rect: number[]; shared: number };
const eps = 1e-5;
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const vec = (f: (i: number) => number): Vec3 => [f(0), f(1), f(2)];
const directions: FaceName[][] = [
  ["west", "east"],
  ["down", "up"],
  ["north", "south"],
];

function radius(b: Box, axis: Vec3) {
  return b.axes.reduce((r, u, i) => r + Math.abs(dot(u, axis)) * b.half[i], 0);
}
function relation(a: Box, b: Box) {
  const delta = vec((i) => b.center[i] - a.center[i]);
  const gap = (axis: Vec3) => Math.abs(dot(delta, axis)) - radius(a, axis) - radius(b, axis);
  let contact = false;
  // Separating axes for two oriented boxes, including rotated thin sheets.
  for (const axis of [...a.axes, ...b.axes, ...a.axes.flatMap((u) => b.axes.map((v) => cross(u, v)))]) {
    const length = Math.hypot(...axis);
    if (length < eps) continue;
    const value = gap(axis) / length;
    if (value > eps) return;
    if (value >= -eps) contact = true;
  }
  let coplanar: FaceName[] | undefined;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const alignment = dot(a.axes[i], b.axes[j]);
      if (Math.abs(alignment) < 1 - eps) continue;
      if (a.axes.some((v, k) => k !== i && gap(v) >= -eps) || b.axes.some((v, k) => k !== j && gap(v) >= -eps))
        continue;
      for (const s of [0, 1]) {
        const t = alignment > 0 ? s : 1 - s;
        const af = directions[i][s],
          bf = directions[j][t];
        if (!a.faces.has(af) || !b.faces.has(bf)) continue;
        const ca = (s - 0.5) * a.dim[i],
          cb = dot(delta, a.axes[i]) + (t - 0.5) * b.dim[j] * alignment;
        if (Math.abs(ca - cb) < eps) coplanar = [af, bf];
      }
    }
  if (coplanar) return { code: "COPLANAR" as const, faces: coplanar };
  if (contact) return;
  const contains = (outer: Box, inner: Box) =>
    outer.axes.every((axis, i) => Math.abs(dot(delta, axis)) + radius(inner, axis) <= outer.half[i] + eps);
  const outer = contains(a, b) ? a : contains(b, a) ? b : null;
  if (!outer) return { code: "INTERSECTION" as const };
  const inner = outer === a ? b : a;
  const margin = vec((i) => outer.half[i] - inner.half[i]);
  if (
    Math.hypot(...delta) < eps &&
    outer.dim.every(
      (d, i) =>
        d < 0 && inner.dim[i] > 0 && margin[i] > eps && Math.abs(dot(outer.axes[i], inner.axes[i])) > 1 - eps,
    )
  )
    return { code: "OUTLINE_CANDIDATE" as const, outer: outer.cube.uuid, margin };
  return { code: "NESTED" as const, outer: outer.cube.uuid };
}

export function inspectModel(
  nodes: SurfaceNode[],
  sheets: Sheet[],
  options: {
    profile: Profile;
    rules?: Partial<Record<Rule, Severity>>;
    offset?: number;
    limit?: number;
  },
) {
  const profile = options.profile;
  const rules: Record<Rule, Severity> = { ...RULES };
  if (profile === "solid")
    Object.assign(rules, {
      PLANE: "error",
      INVERTED: "warn",
      INTERSECTION: "warn",
      DEGENERATE: "error",
      UNASSIGNED_FACE: "warn",
    });
  if (profile === "generic") Object.assign(rules, { PLANE: "warn", INVERTED: "warn", UNASSIGNED_FACE: "warn" });
  Object.assign(rules, options.rules);
  const byId = new Map(nodes.map((n) => [n.uuid, n]));
  const textures = new Map(sheets.map((t) => [t.id, t]));
  const findings: Finding[] = [];
  const summary = { errors: 0, warns: 0, infos: 0 };
  const counts: Partial<Record<Rule, number>> = {};
  function add(code: Rule, node: SurfaceNode, extra: Record<string, unknown> = {}) {
    const severity = rules[code];
    if (severity === "off") return;
    counts[code] = (counts[code] ?? 0) + 1;
    summary[severity === "error" ? "errors" : severity === "warn" ? "warns" : "infos"]++;
    if (findings.length < 20000) findings.push({ code, severity, uuid: node.uuid, name: node.name, ...extra });
  }
  const boxes: Box[] = [];
  const islands = new Map<string, Map<string, Island>>();
  const parents = new Set(nodes.map((n) => n.parent));
  for (const cube of nodes) {
    const tree = [cube];
    const seen = new Set([cube.uuid]);
    let p = cube.parent;
    while (p) {
      const g = byId.get(p);
      if (!g || g.type !== "group") {
        add("MISSING_PARENT", cube, { parent: p });
        break;
      }
      if (seen.has(p)) {
        add("PARENT_CYCLE", cube);
        break;
      }
      seen.add(p);
      tree.push(g);
      p = g.parent;
    }
    if (cube.type === "group") {
      if (!parents.has(cube.uuid)) add("EMPTY_GROUP", cube);
      continue;
    }
    if (
      !cube.from ||
      !cube.to ||
      [cube.from, cube.to, cube.origin, cube.rotation].some((v) => v.length !== 3 || !v.every(Number.isFinite))
    ) {
      add("INVALID_GEOMETRY", cube);
      continue;
    }
    const dim = signedExtent(cube);
    const half = vec((i) => Math.abs(dim[i]) / 2);
    if (!dim.every(Number.isFinite)) {
      add("INVALID_GEOMETRY", cube);
      continue;
    }
    const zero = half.filter((x) => x < eps).length;
    if (dim.some((x) => x < 0)) add("INVERTED", cube, { dimensions: dim });
    if (dim.some((x) => Math.abs(x) > eps && Math.abs(x) < 0.5)) add("THIN", cube, { dimensions: dim });
    const faces = new Set<FaceName>();
    for (const face of FACE_NAMES) {
      const f = cube.faces?.[face];
      if (!f || f.texture === null || f.enabled === false || Math.min(...faceSize(cube, face)) < eps) continue;
      faces.add(face);
      const sheet = f.texture && textures.get(f.texture);
      if (f.texture === false) add("UNASSIGNED_FACE", cube, { face });
      else if (!sheet) add("MISSING_TEXTURE", cube, { face, texture: f.texture });
      if (!f.uv || f.uv.length !== 4 || !f.uv.every(Number.isFinite)) {
        add("INVALID_UV", cube, { face });
        continue;
      }
      if (![0, 90, 180, 270].includes(f.rotation ?? 0)) add("INVALID_UV_ROTATION", cube, { face });
      if (!sheet) continue;
      const [a, b, c, d] = f.uv;
      const rect = [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
      if (rect[0] < -eps || rect[1] < -eps || rect[2] > sheet.uvWidth + eps || rect[3] > sheet.uvHeight + eps)
        add("UV_OUT_OF_BOUNDS", cube, { face, uv: f.uv, canvas: [sheet.uvWidth, sheet.uvHeight] });
      if (a === c || b === d) {
        add("COLLAPSED_UV", cube, { face });
        continue;
      }
      if (!islands.has(sheet.id)) islands.set(sheet.id, new Map());
      const set = islands.get(sheet.id)!;
      const key = rect.join(",");
      const existing = set.get(key);
      if (existing) existing.shared++;
      else set.set(key, { cube, face, rect, shared: 1 });
    }
    if (zero === 1 && faces.size) add("PLANE", cube, { faces: [...faces] });
    else if (zero) add("DEGENERATE", cube, { dimensions: dim });
    if (!faces.size || tree.some((n) => n.visibility === false)) continue;
    let center = localCenter(cube);
    let axes: Vec3[] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    for (const node of tree) {
      center = rotatePoint(center, node.origin, node.rotation);
      axes = axes.map((axis) => rotatePoint(axis, [0, 0, 0], node.rotation));
    }
    const box = { cube, center, axes, half, faces, dim, minX: 0, maxX: 0 };
    const r = radius(box, [1, 0, 0]);
    box.minX = center[0] - r;
    box.maxX = center[0] + r;
    boxes.push(box);
  }
  let comparisons = 0;
  boxes.sort((a, b) => a.minX - b.minX);
  outer: for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length && boxes[j].minX <= boxes[i].maxX + eps; j++) {
      if (++comparisons > 200000) break outer;
      const match = relation(boxes[i], boxes[j]);
      if (match) {
        const { code, ...detail } = match;
        add(code, boxes[i].cube, { other: boxes[j].cube.uuid, ...detail });
      }
    }
  let uvPairs = 0;
  for (const [texture, set] of islands) {
    const unique = [...set.values()].sort((a, b) => a.rect[0] - b.rect[0]);
    for (const u of unique)
      if (u.shared > 1) add("UV_SHARED", u.cube, { face: u.face, texture, count: u.shared, rect: u.rect });
    loop: for (let i = 0; i < unique.length; i++)
      for (let j = i + 1; j < unique.length && unique[j].rect[0] < unique[i].rect[2] - eps; j++) {
        if (++uvPairs > 500000) break loop;
        const a = unique[i],
          b = unique[j];
        if (a.rect[3] > b.rect[1] + eps && b.rect[3] > a.rect[1] + eps)
          add("UV_PARTIAL", a.cube, { face: a.face, other: b.cube.uuid, other_face: b.face, texture });
      }
  }
  const start = options.offset ?? 0,
    end = start + (options.limit ?? 100);
  const order = { error: 0, warn: 1, info: 2, off: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);
  return {
    profile,
    summary,
    counts,
    findings: findings.slice(start, end),
    next_offset: end < findings.length ? end : null,
    truncated:
      comparisons > 200000 ||
      uvPairs > 500000 ||
      findings.length < summary.errors + summary.warns + summary.infos,
  };
}
