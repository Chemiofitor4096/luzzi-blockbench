import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  measureModel,
  inspectModel,
  analyzeTexelDensity,
  atlasUv,
  faceLocalToAtlas,
  resolveFaceSpace,
  signedExtent,
  faceSize,
} from "../dist/index.js";

const samples = JSON.parse(readFileSync(new URL("./fixtures/minecraft.json", import.meta.url)));
const sheet = { id: "t", width: 16, height: 16, uvWidth: 16, uvHeight: 16, frames: 1, frame: 0 };
const face = (uv = [0, 0, 4, 4], rotation = 0, texture = "t") => ({ uv, rotation, texture });
const cube = (uuid, from = [0, 0, 0], to = [4, 4, 1], faces = { north: face() }) => ({
  uuid,
  type: "cube",
  name: uuid,
  from,
  to,
  faces,
  origin: [0, 0, 0],
  rotation: [0, 0, 0],
});
const inspect = (els, opts = {}) => inspectModel(els, [sheet], { profile: "minecraft", ...opts });
const analyze = (els, opts = {}, tex = sheet) => analyzeTexelDensity(els, [tex], { sample: false, ...opts });

test("the 20 loom strips have two usable faces each, sharing exact UVs", () => {
  const strips = samples.strips.map(([from, to, origin, rotation, faces], i) => ({
    ...cube(
      "strip" + i,
      from,
      to,
      Object.fromEntries(Object.entries(faces).map(([k, [uv, r]]) => [k, face(uv, r)])),
    ),
    origin,
    rotation,
  }));
  const r = inspect(strips);
  expect(r.counts.PLANE).toBe(20);
  expect(r.summary.errors).toBe(0);
  expect(r.counts.UV_SHARED).toBeGreaterThan(0);
  expect(analyze(strips).summary.faces).toBe(40);
  expect(inspect(strips, { profile: "solid" }).summary.errors).toBe(20);
  expect(inspect(strips, { profile: "solid", rules: { PLANE: "off" } }).summary.errors).toBe(0);
});

test("eight measured outline pairs retain their rotations, pivots and 0.25 margin", () => {
  const shells = samples.outlinePairs.flatMap((pair, i) =>
    pair.map(([from, to, origin, rotation], j) => ({
      ...cube(i + "-" + j, from, to),
      origin,
      rotation,
    })),
  );
  const result = inspect(shells);
  expect(result.counts.INVERTED).toBe(8);
  expect(result.counts.OUTLINE_CANDIDATE).toBe(8);
  expect(result.summary.errors).toBe(0);
  for (const f of result.findings.filter((f) => f.code === "OUTLINE_CANDIDATE"))
    f.margin.forEach((m) => expect(m).toBeCloseTo(0.25, 6));
});

test("continuous crafting-table top covers 16x16 pixels with a recessed panel", () => {
  const top = samples.top.map(([from, to, uv], i) => cube("top" + i, from, to, { up: face(uv) }));
  const r = analyze(top);
  expect(r.dominant_density).toBe(1);
  expect(r.faces.reduce((s, f) => s + f.pixel_span[0] * f.pixel_span[1], 0)).toBe(256);
  expect(r.seams).toEqual([]);
  expect(inspect(top).counts.UV_PARTIAL).toBeUndefined();
});

test("a crossed torch and an inverted cavity are valid Minecraft forms", () => {
  const planes = [
    cube("a", [-2, 0, 0], [2, 4, 0], { north: face(), south: face(), east: face([0, 0, 0, 0], 0, null) }),
    cube("b", [0, 0, -2], [0, 4, 2], { west: face(), east: face() }),
  ];
  for (const c of planes) c.rotation = [0, 45, 0];
  const r = inspect([...planes, cube("basin", [2, 14, 2], [14, 1, 14])]);
  expect(r.counts).toMatchObject({ PLANE: 2, INVERTED: 1 });
  expect(r.summary.errors).toBe(0);
  expect(r.counts.COPLANAR).toBeUndefined();
});

test("a planar sheet with no usable face is distinguished from a thin solid", () => {
  const r = inspect([cube("bad", [1, 0, 0], [1, 4, 1]), cube("cloth", [1, 0, 0], [1.25, 4, 4])]);
  expect(r.counts).toMatchObject({ DEGENERATE: 1, THIN: 1 });
  expect(r.counts.PLANE).toBeUndefined();
});

test("nested rotations and separated 45-degree crystal edges avoid AABB false positives", () => {
  const a = cube("a", [0, 0, 0], [6, 0.25, 1]),
    b = cube("b", [0, 1, 0], [6, 1.25, 1]);
  for (const c of [a, b]) c.rotation = [0, 0, 45];
  expect(inspect([a, b]).counts.COPLANAR).toBeUndefined();
  expect(inspect([a, b]).counts.INTERSECTION).toBeUndefined();
  b.from = [1, 0, 0];
  b.to = [7, 0.25, 1];
  expect(inspect([a, b]).counts.COPLANAR).toBe(1);
});

test("orthogonal face dimensions, signed extents, inflate and stretch", () => {
  const c = { ...cube("a", [6, 0, 0], [2, 3, 5]), inflate: 0.25, stretch: [1, 2, 1] };
  expect(signedExtent(c)).toEqual([-3.5, 7, 5.5]);
  const m = measureModel([c]);
  expect(m.bounds).toMatchObject({ size: [3.5, 7, 5.5], center: [4, 1.5, 2.5] });
  expect(m.total_volume).toEqual(3.5 * 7 * 5.5);
  const scaled = { ...c, origin: [1, 2, 3], meshScale: [2, 1, 1] };
  expect(measureModel([scaled]).bounds.center).toEqual([7, 1.5, 2.5]);
  expect(faceSize(scaled, "north")).toEqual([7, 7]);
  expect(faceSize(c, "north")).toEqual([3.5, 7]);
  expect(faceSize(c, "east")).toEqual([5.5, 7]);
  expect(faceSize(c, "down")).toEqual([3.5, 5.5]);
});

test.each([
  [0, [0, 0]],
  [90, [0, 3]],
  [180, [1, 3]],
  [270, [1, 0]],
])("native face vertex top left at %d degrees", (turn, expected) => {
  expect(faceLocalToAtlas(resolveFaceSpace([0, 0, 2, 4], turn), 0, 0)).toEqual(expected);
  expect(faceLocalToAtlas(resolveFaceSpace([2, 0, 0, 4], turn), 0, 0)).toEqual([1 - expected[0], expected[1]]);
});

test("UV flips, uneven atlas scaling and animation strips use effective frame size", () => {
  const texture = { ...sheet, width: 32, height: 144, frames: 3, frame: 2 };
  const uv = [12, 6, 4, 2];
  expect(atlasUv(uv, texture)).toEqual([24, 114, 8, 102]);
  const c = cube("a", [0, 0, 0], [3, 4, 1], { north: face(uv, 270) });
  const r = analyze([c], {}, texture);
  expect(r.faces[0]).toMatchObject({
    size: [3, 4],
    pixel_span: [12, 16],
    density: [4, 4],
    frame: 2,
    flags: [],
  });
});

test("alpha-aware classification does not score a solid 0.25 trim as a density mismatch", () => {
  const data = new Uint8ClampedArray(16 * 16 * 4);
  data.set([1, 2, 3, 255, 0, 0, 0, 255, 255, 0, 1, 0, 2, 2, 2, 0, 9, 9, 9, 255], 0);
  const tex = { ...sheet, pixels: () => data };
  const els = [
    cube("pattern", [0, 0, 0], [2, 1, 1], { north: face([0, 0, 2, 1]) }),
    cube("trim", [0, 0, 0], [0.25, 1, 1], { north: face([4, 0, 5, 1]) }),
    cube("hidden", [0, 0, 0], [2, 1, 1], { north: face([2, 0, 4, 1]) }),
  ];
  const r = analyze(els, { sample: true }, tex);
  expect(r.dominant_density).toBe(1);
  expect(r.summary.counts).toEqual({ patterned: 1, solid: 1, transparent: 1, unknown: 0 });
  expect(r.faces[1]).toMatchObject({ density: [4, 1], sample: "solid", relative_error: null, flags: [] });
  expect(analyze([els[1]], { sample: true }, tex).dominant_density).toBeNull();
});

test("selecting animation frames changes the pattern but never the density", () => {
  const data = new Uint8ClampedArray(16 * 32 * 4);
  data.set([4, 8, 16, 255], 16 * 16 * 4);
  const tex = { ...sheet, height: 32, frames: 2, pixels: () => data };
  const a = analyze([cube("test")], { sample: true }, tex).faces[0];
  const b = analyze([cube("test")], { sample: true }, { ...tex, frame: 1 }).faces[0];
  expect(a.sample).toBe("transparent");
  expect(b.sample).toBe("patterned");
  expect(a.density).toEqual(b.density);
});

test("fractional UV edges are measurements, not density failures", () => {
  const c = cube("detail", [0, 0, 0], [0.66, 2, 1], { north: face([0, 0, 1.98, 6]) });
  expect(analyze([c], { expected: 3 }).faces[0]).toMatchObject({
    max_grid_offset: 0.02,
    density: [3, 3],
    flags: [],
  });
});

test("area weighting beats repeated tiny faces, explicit tolerance and pagination work", () => {
  const els = [
    cube("large"),
    ...Array.from({ length: 20 }, (_, i) => cube("tiny" + i, [i, 0, 1], [i + 0.1, 0.1, 2])),
  ];
  const r = analyze(els, { limit: 3 });
  expect(r.dominant_density).toBe(1);
  expect(r.next_offset).toBe(3);
  expect(r.summary.issues).toBe(20);
  expect(analyze(els, { detail: "issues", offset: 19 }).faces[0].cube).toBe("tiny19");
  expect(analyze(els, { detail: "summary" }).faces).toEqual([]);
});

test("adjacent coplanar phase checks survive rotations and whole texel offsets", () => {
  const left = cube("left"),
    right = cube("right", [4, 0, 0], [8, 4, 1], { north: face([8, 5, 4, 1]) });
  for (const c of [left, right]) c.rotation = [0, 45, 0];
  expect(analyze([left, right]).seams).toEqual([]);
  right.faces.north.uv = [8, 5.5, 4, 1.5];
  expect(analyze([left, right]).seams[0].offset_texels).toBe(0.5);
  right.from[2] = 0.25;
  expect(analyze([left, right]).seams).toEqual([]);
});

test("invalid data and missing resources are distinct from intentionally disabled faces", () => {
  const c = cube("test", [0, 0, 0], [3, 2, 1], {
    north: face([0, 0, 1, 2], 0, "oops"),
    south: face([0, 0, 18, 16]),
    up: face([1, 2], 0),
    west: face([0, 0, 1, 1], 0, null),
  });
  const r = inspect([c]);
  expect(r.counts).toEqual({ MISSING_TEXTURE: 1, INVALID_UV: 1, UV_OUT_OF_BOUNDS: 1 });
  expect(r.summary).toMatchObject({ errors: 2, warns: 1 });
});

test("near-equal sampled densities combine by area, ties between distinct scales remain explicit", () => {
  const surfaces = [0.99, 1, 1.01].map((d, i) =>
    cube("s" + i, [0, 0, i], [4, 4, i + 1], { north: face([0, 0, 4 * d, 4 * d]) }),
  );
  const high = cube("high", [4, 0, 0], [9, 5, 1], { north: face([0, 0, 10, 10]) });
  expect(analyze([...surfaces, high]).dominant_density).toBe(1);
  expect(analyze([...surfaces, high]).summary.issues).toBe(1);
  const tie = analyze([cube("a"), cube("b", [0, 0, 1], [4, 4, 2], { north: face([0, 0, 8, 8]) })]);
  expect(tie.dominant_density).toBeNull();
});

test("a late half-texel seam in a large strip survives the broad phase", () => {
  const panels = Array.from({ length: 3000 }, (_, i) => cube("p" + i, [4 * i, 0, 0], [4 * i + 4, 4, 1]));
  panels.at(-1).faces.north.uv = [0, 0.5, 4, 4.5];
  const result = analyze(panels, { detail: "summary" });
  expect(result.seams).toHaveLength(1);
  expect(result.seams[0].offset_texels).toBe(0.5);
  expect(result.seam_scan_truncated).toBe(false);
});
