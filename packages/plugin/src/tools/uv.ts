/** UV coordinates stay in the editor's UV units. For actual bitmap samples
 * and texels per model unit use analyze_texel_density. */
import {
  FACE_NAMES,
  collectUvIslands,
  findUvOverlaps,
  nextPowerOfTwo,
  planUvPack,
  signedExtent,
  type UvIsland,
  type Vec3,
  type FaceName,
} from "@bbmcp/shared";
import { findTexture, requireCube, requireProject, resolveUvMode, refreshCanvas, withUndo } from "../bb.js";
import { CommandError } from "../errors.js";
import type { ToolHandler } from "../dispatch.js";
import { resolvedTexture, textureSheet } from "./quality.js";

function invalid(message: string): never {
  throw new CommandError("E_INVALID_PARAM", message);
}
function textureByName(ref: string) {
  return findTexture(ref) ?? invalid("Unknown texture: " + ref);
}
function selected(refs?: string[]): Cube[] {
  const cubes = refs ? [...new Set(refs.map(requireCube))] : [...Cube.all];
  if (!cubes.length) invalid("No cubes selected.");
  return cubes;
}

function allIslands() {
  const sheets = new Map(Texture.all.map((t) => [t.uuid, textureSheet(t)]));
  return collectUvIslands(
    Cube.all.map((c) => ({
      uuid: c.uuid,
      name: c.name,
      from: c.from as Vec3,
      to: c.to as Vec3,
      stretch: c.stretch as Vec3,
      inflate: c.inflate,
      faces: Object.fromEntries(
        FACE_NAMES.map((side) => {
          const f = c.faces[side];
          return [side, { uv: f.uv, rotation: f.rotation, texture: resolvedTexture(f), enabled: f.enabled }];
        }),
      ),
    })),
    Project.texture_width,
    Project.texture_height,
    sheets,
  );
}

function mapImage(args: any, islands: UvIsland[], texture?: ReturnType<typeof findTexture>) {
  const sheet = texture ? textureSheet(texture.raw) : undefined;
  const w = sheet?.uvWidth ?? Project.texture_width,
    h = sheet?.uvHeight ?? Project.texture_height;
  const scale = (args.max_edge ?? 512) / Math.max(w, h, 1);
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(w * scale));
  out.height = Math.max(1, Math.round(h * scale));
  const ctx = out.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#20242b";
  ctx.fillRect(0, 0, out.width, out.height);
  if (texture && sheet) {
    const fh = sheet.height / sheet.frames;
    texture.read((_, canvas) =>
      ctx.drawImage(canvas, 0, sheet.frame * fh, sheet.width, fh, 0, 0, out.width, out.height),
    );
  }
  ctx.lineWidth = Math.max(1, Math.min(3, scale / 4));
  ctx.font = "11px monospace";
  islands.forEach((island, index) => {
    const hue = (index * 137.508) % 360;
    const [u, v] = island.bounds;
    ctx.strokeStyle = "hsl(" + hue + " 90% 65%)";
    ctx.strokeRect(u * scale, v * scale, island.uv_size[0] * scale, island.uv_size[1] * scale);
    if (args.labels !== false && scale >= 2) {
      ctx.fillStyle = "hsl(" + hue + " 90% 75%)";
      ctx.fillText(island.cube + "." + island.face, u * scale + 2, v * scale + 10);
    }
  });
  return {
    texture: texture?.uuid ?? null,
    width: out.width,
    height: out.height,
    islands: islands.length,
    mime: "image/png",
    data_url: out.toDataURL("image/png"),
  };
}

function layout(args: any) {
  requireProject();
  const texture = args.texture ? textureByName(args.texture) : undefined;
  const wanted = args.cubes ? new Set(selected(args.cubes).map((c) => c.uuid)) : null;
  const islands = allIslands().filter(
    (i) => (!wanted || wanted.has(i.cube_uuid)) && (!texture || texture.uuid === i.texture),
  );
  const overlap = args.include_overlaps === false ? undefined : findUvOverlaps(islands);
  const sheets = Texture.all
    .filter((t) => !texture || texture.uuid === t.uuid)
    .map((t) => {
      const s = textureSheet(t);
      return {
        texture: t.uuid,
        uv_size: [s.uvWidth, s.uvHeight],
        bitmap_size: [s.width, s.height],
        frame: s.frame,
        frames: s.frames,
      };
    });
  const start = args.offset ?? 0,
    end = start + (args.limit ?? 250);
  const ids = new Set(islands.map((i) => i.texture).filter(Boolean));
  if (args.image && !texture && ids.size > 1) invalid("Specify texture for a UV image with several atlases.");
  const backdrop = texture ?? (ids.size === 1 ? findTexture([...ids][0]!) : undefined);
  return {
    project_id: Project.uuid,
    unit: "uv",
    sheets,
    project_uv_size: [Project.texture_width, Project.texture_height],
    islands: islands.slice(start, end),
    next_offset: end < islands.length ? end : null,
    overlaps: overlap?.pairs,
    summary: {
      islands: islands.length,
      out_of_bounds: islands.filter((i) => i.out_of_bounds).length,
      shared_regions: overlap?.shared,
      partial_pairs: overlap?.partial,
      overlaps_truncated: overlap?.truncated,
    },
    map: args.image ? mapImage(args, islands, backdrop) : undefined,
  };
}

function checkMode(mode: "box" | "face") {
  if (Format.optional_box_uv === false && Boolean(Format.box_uv) !== (mode === "box"))
    invalid("This format does not support the requested UV mode.");
}

function mapOrPack(args: any) {
  requireProject();
  if (args.faces) invalid("Use cubes for auto and pack, faces for transform.");
  const mode = resolveUvMode(args.mode);
  checkMode(mode);
  const filter = args.texture ? textureByName(args.texture) : undefined;
  const wanted = new Map(selected(args.cubes).map((c) => [c.uuid, c]));
  const islands = allIslands();
  const byCube = new Map<string, Partial<Record<FaceName, number>>>();
  const assigned = new Set<string>();
  for (const i of islands) {
    if (!wanted.has(i.cube_uuid) || (filter && filter.uuid !== i.texture)) continue;
    if (i.texture) assigned.add(i.texture);
    if (!byCube.has(i.cube_uuid)) byCube.set(i.cube_uuid, {});
    byCube.get(i.cube_uuid)![i.face] = i.rotation;
  }
  if (!byCube.size) invalid("No enabled faces match the selection.");
  const cubes = [...byCube.keys()].map((id) => wanted.get(id)!);
  const excluded = islands.filter((i) => byCube.has(i.cube_uuid) && filter && i.texture !== filter.uuid);
  if (excluded.length && (mode === "box" || args.action === "auto" || cubes.some((c) => c.box_uv)))
    invalid("This mapping would change faces on another texture. Use face UVs or select whole cubes.");
  if (args.action === "auto") {
    return withUndo({ elements: cubes }, "Auto UV", () => {
      for (const c of cubes) {
        const inactive = FACE_NAMES.filter((side) => byCube.get(c.uuid)![side] === undefined).map((side) => ({
          side,
          uv: [...c.faces[side].uv],
          rotation: c.faces[side].rotation,
        }));
        c.box_uv = mode === "box";
        c.autouv = 1;
        c.mapAutoUV();
        for (const { side, uv, rotation } of inactive) {
          c.faces[side].uv = uv as [number, number, number, number];
          c.faces[side].rotation = rotation;
        }
      }
      refreshCanvas(cubes);
      return { mode, updated: cubes.map((c) => c.uuid) };
    });
  }
  if (assigned.size > 1) invalid("Select a single texture when packing several atlases.");
  const texture =
    filter ??
    (assigned.size ? textureByName([...assigned][0]) : Texture.all.length === 1 ? findTexture() : undefined);
  const sheet = texture && textureSheet(texture.raw);
  const w = sheet?.uvWidth ?? Project.texture_width,
    h = sheet?.uvHeight ?? Project.texture_height;
  const padding = args.padding ?? 1;
  const fixed =
    args.preserve_others === false
      ? []
      : islands.filter(
          (i) => !byCube.has(i.cube_uuid) && (!i.texture || !texture || i.texture === texture.uuid),
        );
  const startY = fixed.reduce((v, i) => Math.max(v, Math.ceil(i.bounds[3] + padding)), 0);
  const plan = planUvPack(
    cubes.map((c) => ({
      uuid: c.uuid,
      name: c.name,
      faces: byCube.get(c.uuid),
      from: mode === "box" ? (c.from as Vec3) : ([0, 0, 0] as Vec3),
      to: mode === "box" ? (c.to as Vec3) : signedExtent(c),
    })),
    { mode, texW: w, padding, startY },
  );
  const used = plan.used;
  const resize = used[0] > w || used[1] > h;
  if (resize && !args.auto_resize)
    invalid("Packed UV extent " + used.join("x") + " exceeds " + w + "x" + h + ".");
  if (
    resize &&
    (Format.per_texture_uv_size ||
      Texture.all.length > 1 ||
      texture?.raw.layers_enabled ||
      (sheet && (sheet.frames !== 1 || sheet.width !== w || sheet.height !== h)))
  )
    invalid("Auto-resize requires a single flat, static atlas with a 1:1 project UV canvas.");
  const target = used.map((extent, i) => {
    const value = Math.max(i ? h : w, extent);
    return resize && args.power_of_two !== false ? nextPowerOfTwo(value) : value;
  });
  if (Math.max(...used) > (args.max_size ?? 8192) || (resize && Math.max(...target) > (args.max_size ?? 8192)))
    invalid("Packing would exceed max_size.");
  return withUndo(
    {
      elements: cubes,
      uv_mode: resize,
      textures: resize && texture ? [texture.raw] : [],
      bitmap: resize && !!texture,
    },
    "Pack UV",
    () => {
      if (resize) {
        if (texture)
          texture.edit((ctx, canvas) => {
            const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
            texture.raw.width = canvas.width = target[0];
            texture.raw.height = canvas.height = target[1];
            ctx.putImageData(pixels, 0, 0);
          }, "Expand atlas");
        Project.texture_width = target[0];
        Project.texture_height = target[1];
      }
      for (const item of plan.items) {
        const cube = wanted.get(item.uuid)!;
        cube.autouv = 0;
        cube.box_uv = mode === "box";
        if ("uv_offset" in item) cube.uv_offset = item.uv_offset;
        else
          for (const { face, uv } of item.faces) {
            const old = cube.faces[face].uv;
            if (old[2] < old[0]) [uv[0], uv[2]] = [uv[2], uv[0]];
            if (old[3] < old[1]) [uv[1], uv[3]] = [uv[3], uv[1]];
            cube.faces[face].uv = uv;
          }
      }
      refreshCanvas(cubes);
      return { mode, packed: cubes.length, used, uv_size: target, texture: texture?.uuid ?? null };
    },
  );
}

function transform(args: any) {
  requireProject();
  checkMode("face");
  if (!args.faces?.length || args.cubes) invalid("UV transform requires explicit faces.");
  const filter = args.texture ? textureByName(args.texture) : undefined;
  const entries = args.faces.map(({ cube: ref, face: side }: { cube: string; face: FaceName }) => {
    const cube = requireCube(ref),
      face = cube.faces[side];
    const id = resolvedTexture(face);
    if (id === null || face.enabled === false) invalid("Face is disabled.");
    if (filter && filter.uuid !== id) invalid("Face does not belong to this texture.");
    const texture = id && textureByName(id);
    return { cube, face, sheet: texture ? textureSheet(texture.raw) : undefined };
  });
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { face } of entries)
    for (let i = 0; i < 2; i++) {
      bounds[i] = Math.min(bounds[i], face.uv[i], face.uv[i + 2]);
      bounds[i + 2] = Math.max(bounds[i + 2], face.uv[i], face.uv[i + 2]);
    }
  const pivot = args.pivot ?? [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2];
  const [dx, dy] = args.translate ?? [0, 0],
    [sx, sy] = args.scale ?? [1, 1];
  const turns = Number(args.rotate ?? "0") / 90;
  const point = (u: number, v: number) => {
    let x = (u - pivot[0]) * sx,
      y = (v - pivot[1]) * sy;
    for (let k = 0; k < turns; k++) [x, y] = [-y, x];
    return [x + pivot[0] + dx, y + pivot[1] + dy];
  };
  const next = entries.map(({ cube, face, sheet }: any) => {
    const [a, b, c, d] = face.uv;
    const [x, y] = point(a, b),
      [z, w] = point(c, d);
    // Rotate the atlas corners while keeping the same pixel at each model vertex.
    const uv = [
      [x, y, z, w],
      [z, y, x, w],
      [z, w, x, y],
      [x, w, z, y],
    ][turns];
    const rotation = ((face.rotation ?? 0) + 360 - turns * 90) % 360;
    const width = sheet?.uvWidth ?? Project.texture_width,
      height = sheet?.uvHeight ?? Project.texture_height;
    if (args.clamp_to_texture !== false && uv.some((v, i) => v < 0 || v > (i % 2 ? height : width)))
      invalid("Transformed UV leaves texture bounds.");
    return { cube, face, uv, rotation };
  });
  const cubes = [...new Set<Cube>(next.map((e: any) => e.cube))];
  return withUndo({ elements: cubes }, "Transform UV", () => {
    for (const { cube, face, uv, rotation } of next) {
      cube.box_uv = false;
      cube.autouv = 0;
      face.uv = uv;
      face.rotation = rotation;
    }
    refreshCanvas(cubes);
    return { updated: cubes.map((c) => c.uuid) };
  });
}

export const uvTools: Record<string, ToolHandler> = {
  get_uv_layout: layout,
  edit_uv: (args) => (args.action === "transform" ? transform(args) : mapOrPack(args)),
};
