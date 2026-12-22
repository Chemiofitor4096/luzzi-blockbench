/** Pixel operations and scoped PNG transport. */
import {
  atlasUv,
  type PaintOp,
  faceLocalToAtlas,
  parseColor,
  resolveFaceSpace,
  revisionFromPixels,
  toHex,
} from "@bbmcp/shared";
import { CommandError } from "../errors.js";
import { findTexture, refreshCanvas, requireCube, requireProject, withUndo } from "../bb.js";
import { createTexture } from "../host.js";
import { readScopedFile, writeScopedFile } from "../session.js";
import { textureSheet, resolvedTexture } from "./quality.js";
import type { ToolHandler } from "../dispatch.js";

/* ------------------------------------------------------------------ helpers */

function textureOrThrow(ref?: string) {
  requireProject();
  const texture = findTexture(ref);
  if (!texture)
    throw new CommandError(
      "E_NOT_FOUND",
      ref ? `Texture not found: ${ref}` : "No texture — call ensure_texture first.",
    );
  return texture;
}

function imageOf(texture: ReturnType<typeof textureOrThrow>): ImageData {
  return texture.read((ctx, canvas) => ctx.getImageData(0, 0, canvas.width, canvas.height));
}

function revisionOf(texture: ReturnType<typeof textureOrThrow>): string {
  return texture.read((ctx, canvas) =>
    revisionFromPixels(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height),
  );
}

function assertRevision(texture: ReturnType<typeof textureOrThrow>, expected?: string): void {
  if (!expected) return;
  const actual = revisionOf(texture);
  if (actual !== expected)
    throw new CommandError(
      "E_PARTIAL_FORBIDDEN",
      "Texture changed since it was read; read get_texture again and redo the edit.",
      { expected, actual },
    );
}

function rgbaOf(color: string | null): [number, number, number, number] {
  if (color === null) return [0, 0, 0, 0];
  const parsed = parseColor(color);
  if (!parsed?.every(Number.isFinite)) throw new CommandError("E_INVALID_PARAM", `Invalid CSS color: ${color}`);
  return parsed;
}

function setPixel(image: ImageData, x: number, y: number, rgba: [number, number, number, number]): boolean {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return false;
  image.data.set(rgba, (y * image.width + x) * 4);
  return true;
}

function getPixel(image: ImageData, x: number, y: number): [number, number, number, number] {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return [0, 0, 0, 0];
  const i = (y * image.width + x) * 4;
  return [image.data[i], image.data[i + 1], image.data[i + 2], image.data[i + 3]];
}

const internal: Record<string, ToolHandler> = {
  ensure_texture: (args: { name?: string; width?: number; height?: number; fill?: string }) => {
    requireProject();
    const name = args?.name ?? "texture";
    const width = args?.width ?? Project.texture_width;
    const height = args?.height ?? Project.texture_height;
    const existing = findTexture(name);
    if (existing)
      return {
        ok: true,
        existing: true,
        uuid: existing.uuid,
        name: existing.name,
        size: [existing.width, existing.height],
      };
    return withUndo({ textures: [], bitmap: true }, `ensure_texture ${name}`, (track) => {
      const texture = createTexture({ name, width, height, fill: args?.fill });
      track.addTextures([texture.raw]);
      return { ok: true, existing: false, uuid: texture.uuid, name: texture.name, size: [width, height] };
    });
  },

  assign_texture: (args: { texture?: string; cubes: string[]; faces?: string[] }) => {
    requireProject();
    const texture = textureOrThrow(args?.texture);
    const cubes = args.cubes.map((ref) => requireCube(ref));
    if (args.faces && cubes.some((c) => c.box_uv)) invalid("Assign a whole box-UV cube or switch to face UVs.");
    return withUndo({ elements: cubes }, "Assign texture", () => {
      for (const cube of cubes) {
        for (const [key, f] of Object.entries(cube.faces) as [string, any][]) {
          if (f.texture !== null && f.enabled !== false && (!args.faces || args.faces.includes(key)))
            f.texture = texture.uuid;
        }
      }
      refreshCanvas(cubes.map((c: any) => ({ uuid: c.uuid })));
      return { ok: true, undo_label: "Assign texture", cubes: cubes.length, faces: args?.faces ?? "all" };
    });
  },

  import_texture_png: async (args: {
    path: string;
    texture?: string;
    name?: string;
    expected_revision?: string;
  }) => {
    requireProject();
    const active = Project;
    const bytes = readScopedFile(args.path);
    if (![137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value))
      invalid("Expected a PNG file.");
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + 0x8000)));
    const dataUrl = `data:image/png;base64,${btoa(binary)}`;
    const image = await new Promise<Image>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new CommandError("E_INVALID_PARAM", "PNG decode failed."));
      img.src = dataUrl;
    });
    if (Project !== active)
      throw new CommandError("E_INVALID_PARAM", "Project changed while decoding the PNG.");
    if (!args.texture && findTexture(args.name ?? "imported_texture"))
      throw new CommandError("E_INVALID_PARAM", "Provide a unique name or a target texture UUID.");
    const existing = args?.texture ? textureOrThrow(args.texture) : undefined;
    if (existing) {
      writable(existing);
      assertRevision(existing, args?.expected_revision);
    }
    return withUndo(
      { textures: existing ? [existing.raw] : [], bitmap: true },
      "import_texture_png",
      (track) => {
        const target =
          existing ??
          createTexture({
            name: args?.name ?? "imported_texture",
            width: image.naturalWidth,
            height: image.naturalHeight,
            fill: "rgba(0,0,0,0)",
          });
        track.addTextures([target.raw]);
        target.edit((ctx, canvas) => {
          target.raw.width = canvas.width = image.naturalWidth;
          target.raw.height = canvas.height = image.naturalHeight;
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0);
        }, "import_texture_png");
        refreshCanvas();
        return {
          ok: true,
          undo_label: "import_texture_png",
          name: target.name,
          uuid: target.uuid,
          size: [image.naturalWidth, image.naturalHeight],
          bytes: bytes.byteLength,
          revision: revisionOf(target),
        };
      },
    );
  },

  export_texture_png: (args: { path: string; texture?: string; overwrite?: boolean }) => {
    requireProject();
    const texture = textureOrThrow(args?.texture);
    const dataUrl = texture.toDataURL(Math.max(texture.width, texture.height));
    const encoded = dataUrl.split(",", 2)[1] ?? "";
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const written = writeScopedFile(args.path, bytes, args.overwrite);
    return { ok: true, name: texture.name, size: [texture.width, texture.height], ...written };
  },
};

type RGBA = [number, number, number, number];
type Bitmap = ReturnType<typeof textureOrThrow>;
type Area = {
  width: number;
  height: number;
  read: (x: number, y: number) => RGBA;
  write: (x: number, y: number, color: RGBA) => void;
};
function invalid(message: string): never {
  throw new CommandError("E_INVALID_PARAM", message);
}

function targetTexture(args: any): Bitmap {
  let ref = args.texture;
  const face = args.face ?? args.edits?.find((e: any) => e.face)?.face;
  if (face && !ref) {
    const id = resolvedTexture(requireCube(face.cube).faces[face.face]);
    if (!id) invalid("This face has no texture. Assign one or specify an atlas.");
    ref = id;
  }
  return textureOrThrow(ref);
}

function area(texture: Bitmap, image: ImageData, params: any, frame?: number): Area {
  let [ox, oy, width, height] = params.rect ?? [0, 0, image.width, image.height];
  let xy = (x: number, y: number): [number, number] => [x + ox, y + oy];
  if (params.face) {
    if (params.rect) invalid("Choose a face or a rect.");
    const f = requireCube(params.face.cube).faces[params.face.face];
    const ref = resolvedTexture(f);
    if (ref === null || f.enabled === false) invalid("Face is disabled.");
    if (ref && ref !== texture.uuid) invalid("Face references a different texture.");
    const sheet = textureSheet(texture.raw, frame);
    if (sheet.frame >= sheet.frames) invalid("Animation frame out of range.");
    const uv = atlasUv(f.uv, sheet);
    if (
      !uv.every(Number.isFinite) ||
      uv[0] === uv[2] ||
      uv[1] === uv[3] ||
      f.uv.some((v: number, i: number) => v < 0 || v > (i % 2 ? sheet.uvHeight : sheet.uvWidth))
    )
      invalid("Face has a collapsed or out-of-range UV.");
    const space = resolveFaceSpace(uv, f.rotation);
    width = space.width;
    height = space.height;
    xy = (x, y) => faceLocalToAtlas(space, x, y);
  } else if (frame !== undefined) {
    const sheet = textureSheet(texture.raw, frame);
    const h = sheet.height / sheet.frames;
    if (frame >= sheet.frames || !Number.isInteger(h)) invalid("Invalid animation frame.");
    if (!params.rect) height = h;
    if (oy < 0 || oy + height > h) invalid("Rect exceeds the requested frame.");
    oy += frame * h;
  }
  if (
    ![ox, oy, width, height].every(Number.isInteger) ||
    ox < 0 ||
    oy < 0 ||
    width <= 0 ||
    height <= 0 ||
    (!params.face && (ox + width > image.width || oy + height > image.height))
  )
    invalid("Invalid pixel rect.");
  return {
    width,
    height,
    read: (x, y) => getPixel(image, ...xy(x, y)),
    write: (x, y, color) => {
      if (x < 0 || x >= width || y < 0 || y >= height || !setPixel(image, ...xy(x, y), color))
        invalid("Pixel outside target: " + x + "," + y);
    },
  };
}
function eachPixel(a: Area, fn: (x: number, y: number) => void) {
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) fn(x, y);
}
function checkBounds(a: Area, x: number, y: number) {
  if (x < 0 || x >= a.width || y < 0 || y >= a.height) invalid("Pixel outside target: " + x + "," + y);
}

function draw(target: Area, op: PaintOp, source: (face: any) => Area) {
  const { width: w, height: h, write, read } = target;
  if (op.type === "pixels") {
    for (const p of op.pixels) write(p.x, p.y, rgbaOf(p.color));
  } else if (op.type === "grid") {
    const rows = op.rows.map((row) => Array.from(row));
    if (rows.length !== h || rows.some((row) => row.length !== w))
      invalid("Expected pixel grid " + w + "x" + h);
    const palette = new Map(Object.entries(op.palette).map(([k, v]) => [k, rgbaOf(v)]));
    eachPixel(target, (x, y) =>
      write(x, y, palette.get(rows[y][x]) ?? invalid("Unknown grid symbol: " + rows[y][x])),
    );
  } else if (op.type === "fill") {
    const color = rgbaOf(op.color);
    eachPixel(target, (x, y) => write(x, y, color));
  } else if (op.type === "rect" || op.type === "ellipse") {
    checkBounds(target, op.x, op.y);
    checkBounds(target, op.x + op.width - 1, op.y + op.height - 1);
    const color = rgbaOf(op.color);
    for (let y = 0; y < op.height; y++)
      for (let x = 0; x < op.width; x++)
        if (op.type === "rect" || ((2 * x + 1) / op.width - 1) ** 2 + ((2 * y + 1) / op.height - 1) ** 2 <= 1)
          write(op.x + x, op.y + y, color);
  } else if (op.type === "line") {
    checkBounds(target, op.x, op.y);
    checkBounds(target, op.x2, op.y2);
    const color = rgbaOf(op.color),
      width = op.width ?? 1;
    if (width > Math.max(w, h)) invalid("Line width exceeds target.");
    const n = Math.max(Math.abs(op.x2 - op.x), Math.abs(op.y2 - op.y), 1);
    if (n * width * width > 64000000) invalid("Stroke too large. Use fill or rect.");
    for (let k = 0; k <= n; k++) {
      const x0 = Math.round(op.x + ((op.x2 - op.x) * k) / n) - Math.floor(width / 2);
      const y0 = Math.round(op.y + ((op.y2 - op.y) * k) / n) - Math.floor(width / 2);
      for (let y = Math.max(0, y0); y < Math.min(h, y0 + width); y++)
        for (let x = Math.max(0, x0); x < Math.min(w, x0 + width); x++) write(x, y, color);
    }
  } else if (op.type === "replace" || op.type === "flood") {
    if (op.type === "flood") checkBounds(target, op.x, op.y);
    const from = op.type === "replace" ? rgbaOf(op.from) : read(op.x, op.y);
    const to = rgbaOf(op.type === "replace" ? op.to : op.color);
    const matches = (x: number, y: number) =>
      read(x, y).every((v, i) => Math.abs(v - from[i]) <= (op.tolerance ?? 0));
    if (op.type === "replace")
      eachPixel(target, (x, y) => {
        if (matches(x, y)) write(x, y, to);
      });
    else {
      const seen = new Uint8Array(w * h),
        stack: number[] = [op.x + op.y * w];
      while (stack.length) {
        const i = stack.pop()!,
          x = i % w,
          y = Math.floor(i / w);
        if (seen[i]) continue;
        seen[i] = 1;
        if (!matches(x, y)) continue;
        write(x, y, to);
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++) {
            if (dx && dy && !op.diagonal) continue;
            const k = i + dx + dy * w;
            if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && !seen[k]) stack.push(k);
          }
      }
    }
  } else {
    const src = op.type === "copy" ? source(op.source) : target;
    if (src.width !== w || src.height !== h) invalid("Copy requires equal pixel dimensions.");
    if (op.type === "transform" && ["rotate_90", "rotate_270"].includes(op.operation) && w !== h)
      invalid("Quarter-turns require a square region.");
    const before = new Uint8ClampedArray(w * h * 4);
    eachPixel(src, (x, y) => before.set(src.read(x, y), 4 * (x + y * w)));
    eachPixel(target, (x, y) => {
      let u = x,
        v = y;
      if (op.type === "copy") {
        if (op.flip_x) u = w - 1 - x;
        if (op.flip_y) v = h - 1 - y;
      } else
        switch (op.operation) {
          case "flip_x":
            u = w - 1 - x;
            break;
          case "flip_y":
            v = h - 1 - y;
            break;
          case "rotate_90":
            u = y;
            v = h - 1 - x;
            break;
          case "rotate_180":
            u = w - 1 - x;
            v = h - 1 - y;
            break;
          case "rotate_270":
            u = w - 1 - y;
            v = x;
            break;
        }
      const i = 4 * (u + v * w);
      write(x, y, [before[i], before[i + 1], before[i + 2], before[i + 3]]);
    });
  }
}

function inspectBitmap(args: any, palette: boolean) {
  const texture = targetTexture(args);
  const image = imageOf(texture);
  const revision = revisionFromPixels(image.data, image.width, image.height);
  const a = area(texture, image, args, args.frame);
  const meta = { name: texture.name, uuid: texture.uuid, revision, width: a.width, height: a.height };
  if (palette) {
    const colors = new Map<string, number>();
    let transparent = 0;
    eachPixel(a, (x, y) => {
      const rgba = a.read(x, y);
      if (!rgba[3]) {
        transparent++;
        return;
      }
      const hex = toHex(rgba);
      colors.set(hex, (colors.get(hex) ?? 0) + 1);
    });
    return {
      ...meta,
      transparent,
      unique_colors: colors.size,
      colors: [...colors]
        .sort((a, b) => b[1] - a[1])
        .slice(0, args.max_colors ?? 32)
        .map(([color, count]) => ({ color, count })),
    };
  }
  if (args.output === "revision") return meta;
  if (args.output === "pixels") {
    if (a.width * a.height > 65536) invalid("Pixel response exceeds 65536 samples. Read a smaller rect.");
    const rows = Array.from({ length: a.height }, (_, y) =>
      Array.from({ length: a.width }, (_, x) => toHex(a.read(x, y))),
    );
    return { ...meta, rows };
  }
  const max = args.max_edge ?? 512;
  if (!args.face && !args.rect && args.frame === undefined)
    return { ...meta, data_url: texture.toDataURL(max) };
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, max / Math.max(a.width, a.height));
  canvas.width = Math.max(1, Math.round(a.width * scale));
  canvas.height = Math.max(1, Math.round(a.height * scale));
  const ctx = canvas.getContext("2d")!;
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++)
      setPixel(pixels, x, y, a.read(Math.floor(x / scale), Math.floor(y / scale)));
  ctx.putImageData(pixels, 0, 0);
  return { ...meta, data_url: canvas.toDataURL("image/png") };
}

function writable(tex: Bitmap) {
  if (tex.raw.layers_enabled)
    invalid("Layered bitmaps require an explicit layer selection. This tool edits flat atlases only.");
}

function editBitmap(args: any) {
  const tex = targetTexture(args);
  writable(tex);
  assertRevision(tex, args.expected_revision);
  // Stage the complete batch away from the editor; a failed last stroke
  // cannot leave the texture, history or assignment partly modified.
  const image = imageOf(tex);
  for (const edit of args.edits) {
    const a = area(tex, image, edit, args.frame);
    for (const op of edit.ops) draw(a, op, (face) => area(tex, image, { face }, args.frame));
  }
  return withUndo({ textures: [tex.raw], bitmap: true }, "Edit texture", () => {
    tex.edit((ctx) => ctx.putImageData(image, 0, 0), "Edit texture");
    refreshCanvas();
    return { texture: tex.uuid, edits: args.edits.length, revision: revisionOf(tex) };
  });
}

function resize(args: any) {
  const t = textureOrThrow(args.texture);
  writable(t);
  const scale = args.rescale_uvs === true;
  const sx = args.width / t.width,
    sy = args.height / t.height;
  if (scale && (Format.per_texture_uv_size || Cube.all.some((c) => c.box_uv) || Texture.all.length !== 1))
    invalid("Rescaling UVs requires a single atlas with shared face UVs.");
  const w = Project.texture_width * sx,
    h = Project.texture_height * sy;
  if (scale && (!Number.isInteger(w) || !Number.isInteger(h)))
    invalid("Scaled UV canvas would have fractional dimensions.");
  const before = document.createElement("canvas");
  before.width = t.width;
  before.height = t.height;
  t.read((_, canvas) => before.getContext("2d")!.drawImage(canvas, 0, 0));
  return withUndo(
    { textures: [t.raw], bitmap: true, elements: scale ? [...Cube.all] : [], uv_mode: scale },
    "Resize bitmap",
    () => {
      t.edit((ctx, canvas) => {
        t.raw.width = canvas.width = args.width;
        t.raw.height = canvas.height = args.height;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(before, 0, 0, args.width, args.height);
      }, "Resize bitmap");
      if (scale) {
        for (const cube of Cube.all)
          for (const f of Object.values(cube.faces))
            f.uv = [f.uv[0] * sx, f.uv[1] * sy, f.uv[2] * sx, f.uv[3] * sy];
        Project.texture_width = w;
        Project.texture_height = h;
      }
      refreshCanvas();
      return {
        uuid: t.uuid,
        size: [t.raw.width, t.raw.height],
        uv_scale: scale ? [sx, sy] : null,
        revision: revisionOf(t),
      };
    },
  );
}

export const paintTools: Record<string, ToolHandler> = {
  ensure_texture: (args) => {
    if (args.fill) rgbaOf(args.fill);
    return internal.ensure_texture(args);
  },
  assign_texture: internal.assign_texture,
  resize_texture: resize,
  get_texture: (args) => inspectBitmap(args, false),
  analyze_texture: (args) => inspectBitmap(args, true),
  edit_texture: editBitmap,
  texture_png: (args) => {
    if (args.action === "export") return internal.export_texture_png(args);
    if (args.texture) writable(textureOrThrow(args.texture));
    return internal.import_texture_png(args);
  },
};
