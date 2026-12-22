/**
 * 纯逻辑单元测试 —— 不需要 Blockbench 即可运行:
 *   pnpm --filter @bbmcp/shared test   (先 pnpm run build)
 */
import { test, expect, afterAll } from "vitest";

import {
  rotatePoint,
  composeRotation,
  boundsOfPoints,
  dist,
  geometricVolume,
  parseColor,
  toHex,
  shadeHex,
  makeRandom,
  resolveUvModeFromHints,
  planUvPack,
  collectUvIslands,
  findUvOverlaps,
  resolveFaceSpace,
  faceLocalToAtlas,
  nextPowerOfTwo,
  measureModel,
  compareSilhouettes,
  silhouetteFromRgba,
  revisionFromPixels,
  isBlockbenchSupported,
  parseSemverParts,
  DEFAULTS,
} from "../dist/index.js";

/* ------------------------------------------------------------------ vec */

test("rotatePoint rotates around the pivot, not the origin", () => {
  const p = rotatePoint([1, 0, 0], [0, 0, 0], [0, 0, 90]);
  expect(Math.abs(p[0] - 0) < 1e-9).toBeTruthy();
  expect(Math.abs(p[1] - 1) < 1e-9).toBeTruthy();
  const around = rotatePoint([2, 1, 0], [1, 1, 0], [0, 0, 90]);
  expect(Math.abs(around[0] - 1) < 1e-9, `got ${around}`).toBeTruthy();
  expect(Math.abs(around[1] - 2) < 1e-9).toBeTruthy();
});

test("composeRotation is identity for zero deltas and nests correctly", () => {
  const same = composeRotation([10, 20, 30], [0, 0, 0]);
  expect(Math.abs(same[0] - 10) < 1e-6).toBeTruthy();
  const doubled = composeRotation([10, 0, 0], [10, 0, 0]);
  expect(Math.abs(doubled[0] - 20) < 1e-4, `got ${doubled}`).toBeTruthy();
});

test("geometricVolume honours inflate and guards zero sizes", () => {
  expect(geometricVolume({ from: [0, 0, 0], to: [2, 3, 4] })).toBe(24);
  expect(geometricVolume({ from: [0, 0, 0], to: [2, 3, 4], inflate: -5 })).toBe(336);
  expect(geometricVolume({ from: [1, 1, 1], to: [1, 2, 2] })).toBe(0);
});

test("boundsOfPoints returns min/max", () => {
  const b = boundsOfPoints([
    [0, 0, 0],
    [2, -1, 5],
  ]);
  expect(b.min).toEqual([0, -1, 0]);
  expect(b.max).toEqual([2, 0, 5]);
  expect(dist([0, 0, 0], [3, 4, 0])).toBe(5);
});

/* ----------------------------------------------------------------- color */

test("color parsing accepts hex, rgb, named and rejects junk", () => {
  expect(parseColor("#f00")).toEqual([255, 0, 0, 255]);
  expect(parseColor("#00ff00")).toEqual([0, 255, 0, 255]);
  expect(parseColor("rgb(1, 2, 3)")).toEqual([1, 2, 3, 255]);
  expect(parseColor("not-a-color")).toBe(null);
  expect(toHex([255, 0, 0, 255])).toBe("#ff0000ff");
  expect(shadeHex("#808080", 0.5)).toBe("#404040ff");
});

test("makeRandom is deterministic per seed", () => {
  const a = makeRandom(7);
  const b = makeRandom(7);
  expect(a()).toBe(b());
  expect(a()).toBe(b());
  expect(makeRandom(1)()).not.toBe(makeRandom(2)());
});

/* -------------------------------------------------------------------- uv */

test("resolveUvModeFromHints prefers explicit, then format, then project", () => {
  expect(resolveUvModeFromHints({ explicit: "face", formatId: "geckolib_model" })).toBe("face");
  expect(resolveUvModeFromHints({ formatId: "java_block" })).toBe("face");
  expect(resolveUvModeFromHints({ formatId: "geckolib_model" })).toBe("box");
  expect(resolveUvModeFromHints({ projectBoxUv: false })).toBe("face");
  expect(resolveUvModeFromHints({})).toBe("box");
});

test("planUvPack (box) never overlaps and stays inside the atlas", () => {
  const cubes = [
    { uuid: "a", name: "a", from: [0, 0, 0], to: [4, 4, 4] },
    { uuid: "b", name: "b", from: [6, 0, 0], to: [10, 6, 4] },
    { uuid: "c", name: "c", from: [0, 8, 0], to: [8, 10, 8] },
  ];
  const plan = planUvPack(cubes, { mode: "box", texW: 64, padding: 1 });
  expect(plan.mode).toBe("box");
  expect(plan.items.length).toBe(3);
  for (const item of plan.items) {
    const [x, y] = item.uv_offset;
    expect(x >= 0 && y >= 0, "offset inside atlas").toBeTruthy();
  }
  // 一个 cube 的 box-UV 占用 (2*(w+d)) x (h+d)
  const occupied = new Set();
  for (const item of plan.items) {
    const cube = cubes.find((c) => c.uuid === item.uuid);
    const w = Math.abs(cube.to[0] - cube.from[0]);
    const h = Math.abs(cube.to[1] - cube.from[1]);
    const d = Math.abs(cube.to[2] - cube.from[2]);
    const [x, y] = item.uv_offset;
    for (let dy = 0; dy < h + d; dy += 1)
      for (let dx = 0; dx < 2 * (w + d); dx += 1) {
        const key = `${x + dx},${y + dy}`;
        expect(!occupied.has(key), `overlap at ${key}`).toBeTruthy();
        occupied.add(key);
      }
  }
  expect(plan.used[0] <= 64, `used width ${plan.used[0]}`).toBeTruthy();
});

test("planUvPack (face) gives every face its own rectangle", () => {
  const cubes = [{ uuid: "a", name: "a", from: [0, 0, 0], to: [4, 3, 2] }];
  const plan = planUvPack(cubes, { mode: "face", texW: 64, padding: 1 });
  expect(plan.mode).toBe("face");
  const faces = plan.items[0].faces;
  expect(faces.length).toBe(6);
  const seen = new Set();
  for (const f of faces) {
    const key = f.uv.join(",");
    expect(!seen.has(key), "duplicate face rect").toBeTruthy();
    seen.add(key);
    expect(f.uv[2] - f.uv[0] > 0).toBe(true);
    expect(f.uv[3] - f.uv[1] > 0).toBe(true);
  }
});

test("collectUvIslands reports UV span, flips and out-of-bounds", () => {
  const cubes = [
    {
      uuid: "a",
      name: "a",
      from: [0, 0, 0],
      to: [4, 4, 4],
      faces: {
        north: { uv: [0, 0, 4, 4] },
        east: { uv: [100, 100, 96, 96] },
      },
    },
  ];
  const islands = collectUvIslands(cubes, 16, 16);
  expect(islands.length).toBe(2);
  const north = islands.find((i) => i.face === "north");
  expect(north.uv_size).toEqual([4, 4]);
  expect(north).not.toHaveProperty("density");
  expect(north.out_of_bounds).toBe(false);
  const east = islands.find((i) => i.face === "east");
  expect(east.flip_x).toBe(true);
  expect(east.flip_y).toBe(true);
  expect(east.out_of_bounds).toBe(true);
});

test("UV overlaps use the texture UUID, omit disabled faces and group mirrored reuse", () => {
  const cube = (uuid, texture, uv) => ({
    uuid,
    name: uuid,
    from: [0, 0, 0],
    to: [4, 4, 0],
    faces: {
      north: { uv, texture },
      south: { uv, texture, enabled: false },
      east: { uv, texture },
    },
  });
  const islands = collectUvIslands(
    [
      cube("a", "t", [0, 0, 4, 4]),
      cube("b", "t", [4, 4, 0, 0]),
      cube("c", "t", [2, 0, 6, 4]),
      cube("d", "other", [0, 0, 4, 4]),
      cube("e", null, [0, 0, 4, 4]),
    ],
    16,
    16,
    new Map([["other", { uvWidth: 2, uvHeight: 2 }]]),
  );
  expect(islands.length).toBe(4);
  expect(islands[3].out_of_bounds).toBe(true);
  expect(findUvOverlaps(islands)).toMatchObject({
    shared: 1,
    partial: 1,
    truncated: false,
    pairs: [{ kind: "shared", count: 2 }, { kind: "partial" }],
  });
});

test("face-local paint coordinates honour rotation and UV flips", () => {
  const space = resolveFaceSpace([0, 0, 4, 4], 0);
  expect(space.width).toBe(4);
  expect(space.height).toBe(4);
  expect(faceLocalToAtlas(space, 0, 0)).toEqual([0, 0]);
  const rotated = resolveFaceSpace([0, 0, 4, 4], 90);
  expect(rotated.width).toBe(4);
  expect(rotated.height).toBe(4);
  const flipped = resolveFaceSpace([4, 0, 0, 4], 0);
  expect(faceLocalToAtlas(flipped, 0, 0)).toEqual([3, 0]);
  expect(nextPowerOfTwo(65)).toBe(128);
  expect(nextPowerOfTwo(64)).toBe(64);
});

const ELEMENTS = [
  { uuid: "g1", name: "body", type: "group", parent: null, origin: [0, 12, 0], rotation: [0, 0, 0] },
  {
    uuid: "c1",
    name: "torso",
    type: "cube",
    parent: "g1",
    origin: [0, 12, 0],
    rotation: [0, 0, 0],
    from: [-4, 8, -2],
    to: [4, 16, 2],
  },
  {
    uuid: "c2",
    name: "head",
    type: "cube",
    parent: "g1",
    origin: [0, 16, 0],
    rotation: [0, 0, 0],
    from: [-3, 16, -3],
    to: [3, 22, 3],
  },
  {
    uuid: "c3",
    name: "arm_right",
    type: "cube",
    parent: "g1",
    origin: [5, 14, 0],
    rotation: [0, 0, 0],
    from: [4.5, 10, -1],
    to: [6.5, 16, 1],
  },
  {
    uuid: "c4",
    name: "arm_left",
    type: "cube",
    parent: "g1",
    origin: [-5, 14, 0],
    rotation: [0, 0, 0],
    from: [-6.5, 10, -1],
    to: [-4.5, 16, 1],
  },
];

test("measureModel is hierarchy aware and reports ratios", () => {
  const measured = measureModel(ELEMENTS);
  expect(measured.cubes).toBe(4);
  expect(measured.bounds.min[1]).toBe(8);
  expect(measured.bounds.max[1]).toBe(22);
  expect(measured.bounds.size[1]).toBe(14);
  expect(measured.total_volume > 0).toBeTruthy();
  const head = measured.elements.find((row) => row.name === "head");
  expect(head.size[1]).toBe(6);
});

test("compareSilhouettes turns 'does it look like the reference' into a number", () => {
  const w = 16;
  const h = 16;
  const make = (fill) => {
    const data = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i += 1) {
      const alpha = fill ? 255 : 0;
      data[i * 4] = 128;
      data[i * 4 + 1] = 128;
      data[i * 4 + 2] = 128;
      data[i * 4 + 3] = alpha;
    }
    return silhouetteFromRgba(data, w, h);
  };
  const same = compareSilhouettes(make(true), make(true));
  expect(same.match_percent).toBe(100);
  expect(same.match_percent >= 85).toBeTruthy();
  const half = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      // L 形:左列 + 底行
      if (x !== 0 && y !== h - 1) continue;
      const i = (y * w + x) * 4;
      half[i + 3] = 255;
    }
  const partial = compareSilhouettes(silhouetteFromRgba(half, w, h), make(true));
  expect(partial.match_percent < 100, `got ${partial.match_percent}`).toBeTruthy();
  expect(partial.ref_only_pct > 0).toBeTruthy();
  expect(partial).not.toHaveProperty("advice");
});

test("revisionFromPixels is stable and content sensitive", () => {
  const a = new Uint8Array([1, 2, 3, 4]);
  const b = new Uint8Array([1, 2, 3, 5]);
  expect(revisionFromPixels(a, 2, 2)).toBe(revisionFromPixels(a, 2, 2));
  expect(revisionFromPixels(a, 2, 2)).not.toBe(revisionFromPixels(b, 2, 2));
  expect(revisionFromPixels(a, 2, 2)).toMatch(/^fnv1a32:[0-9a-f]{8}$/);
});

test("protocol helpers", () => {
  expect(parseSemverParts("5.2.1-beta")).toEqual([5, 2, 1]);
  expect(isBlockbenchSupported("5.1.0")).toBe(true);
  expect(isBlockbenchSupported("5.0.9")).toBe(false);
  expect(isBlockbenchSupported("4.99.99")).toBe(false);
  expect(DEFAULTS.mcpPort).toBe(39742);
});
