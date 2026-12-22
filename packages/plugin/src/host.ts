import { boxCorners } from "@bbmcp/shared";
import { CommandError } from "./errors.js";

/* ------------------------------------------------------------- node modules */

export function requireNodeModule<T>(name: string): T {
  const loader =
    typeof require === "function" ? require : (globalThis as { require?: (id: string) => unknown }).require;
  if (!loader)
    throw new CommandError("E_BLOCKBENCH_ERROR", "Node modules unavailable — use the Blockbench DESKTOP app.");
  try {
    const value = loader(name);
    if (!value) throw new Error("denied");
    return value as T;
  } catch {
    throw new CommandError(
      "E_BLOCKBENCH_ERROR",
      `Node module "${name}" unavailable; allow this plugin's desktop module permission and retry.`,
    );
  }
}

/* -------------------------------------------------------------------- toast */

export function toast(message: string, ms = 3000): void {
  try {
    Blockbench?.showQuickMessage?.(message, ms);
  } catch {
    /* ignore */
  }
}

/* --------------------------------------------------------------------- undo */

type Track = {
  addElements: (elements: any[]) => void;
  addTextures: (textures: any[]) => void;
};

/** Native Undo stores the aspect arrays by reference. Keep the same arrays in
 * sync for both finishEdit AND cancelEdit(true), including groups and deletes. */
export function withUndo<T>(aspects: Record<string, any>, label: string, fn: (track: Track) => T): T {
  if ((Undo as any).current_save)
    throw new CommandError("E_BLOCKBENCH_ERROR", "Cannot interrupt an existing editor edit.");
  const state: any = { ...aspects };
  const add = (key: string, items: any[]) => {
    for (const item of items) if (!state[key].includes(item)) state[key].push(item);
  };
  state.elements = [...(aspects.elements ?? [])];
  state.textures = [...(aspects.textures ?? [])];
  if (aspects.outliner || aspects.groups) state.groups = [...(aspects.groups ?? [])];
  const track: Track = {
    addElements(items) {
      for (const e of items) add(e instanceof Group ? "groups" : "elements", [e]);
    },
    addTextures(items) {
      add("textures", items);
    },
  };
  Undo.initEdit(state);
  function sync() {
    if (state.outliner) {
      const cubes = new Set(Cube.all),
        groups = new Set(Group.all);
      state.elements = state.elements.filter((c: any) => !(c instanceof Cube) || cubes.has(c));
      state.groups = state.groups.filter((g: any) => groups.has(g));
    }
  }
  try {
    const result = fn(track);
    sync();
    Undo.finishEdit(label, state);
    return result;
  } catch (error) {
    sync();
    Undo.cancelEdit(true);
    throw error;
  }
}

/* ------------------------------------------------------------------ textures */

export type TextureHandle = {
  uuid: string;
  name: string;
  width: number;
  height: number;
  /** 在 Blockbench 的 texture.edit 中修改位图(计入 undo) */
  edit: (fn: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void, label: string) => void;
  /** 只读访问位图 */
  read: <T>(fn: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => T) => T;
  toDataURL: (maxEdge?: number) => string;
  raw: any;
};

function canvasOf(tex: any): HTMLCanvasElement {
  const canvas = tex?.canvas ?? tex?.getCanvas?.();
  if (!canvas) throw new CommandError("E_BLOCKBENCH_ERROR", "Texture has no canvas");
  return canvas;
}

export function wrapTexture(tex: any): TextureHandle {
  return {
    uuid: tex.uuid,
    name: tex.name,
    width: tex.width ?? tex.canvas?.width ?? 16,
    height: tex.height ?? tex.canvas?.height ?? 16,
    raw: tex,
    edit(fn, label) {
      if (typeof tex.edit === "function") {
        tex.edit(
          (canvas: HTMLCanvasElement) => {
            const ctx = canvas.getContext("2d");
            if (ctx) fn(ctx, canvas);
          },
          { edit_name: label, no_undo: true },
        );
        return;
      }
      const canvas = canvasOf(tex);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context");
      fn(ctx, canvas);
      tex.updateChangesAfterEdit?.();
    },
    read(fn) {
      const canvas = canvasOf(tex);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context");
      return fn(ctx, canvas);
    },
    toDataURL(maxEdge = 256) {
      const canvas = canvasOf(tex);
      const w = canvas.width || tex.width || 16;
      const h = canvas.height || tex.height || 16;
      const scale = Math.min(1, maxEdge / Math.max(w, h, 1));
      if (scale >= 0.999) return canvas.toDataURL("image/png");
      const out = document.createElement("canvas");
      out.width = Math.max(1, Math.round(w * scale));
      out.height = Math.max(1, Math.round(h * scale));
      const ctx = out.getContext("2d");
      if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas, 0, 0, out.width, out.height);
      return out.toDataURL("image/png");
    },
  };
}

export function findTexture(ref?: string): TextureHandle | undefined {
  const all: any[] = Texture?.all ?? [];
  let hit = ref ? all.find((t) => t.uuid === ref) : undefined;
  if (ref && !hit) {
    const matches = all.filter((t) => t.name === ref);
    if (matches.length > 1)
      throw new CommandError("E_INVALID_PARAM", "Ambiguous texture name. Use its UUID: " + ref);
    hit = matches[0];
  }
  if (!ref && all.length > 1)
    throw new CommandError("E_INVALID_PARAM", "Multiple textures. Specify a texture name, UUID or a face.");
  if (!ref) hit = all[0];
  return hit ? wrapTexture(hit) : undefined;
}

export function listTextures(): TextureHandle[] {
  return (Texture?.all ?? []).map((t: any) => wrapTexture(t));
}

/** 新建纹理(带内容),不负责 undo —— 调用方用 withUndo 包裹 */
export function createTexture(opts: {
  name: string;
  width: number;
  height: number;
  fill?: string;
}): TextureHandle {
  const existing = findTexture(opts.name);
  if (existing) return existing;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(opts.width));
  canvas.height = Math.max(1, Math.round(opts.height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context");
  if (opts.fill) {
    ctx.fillStyle = opts.fill;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const tex = new Texture({ name: opts.name });
  // 尺寸先填好,Blockbench 才能按正确尺寸解码 data URL
  tex.width = canvas.width;
  tex.height = canvas.height;
  tex.internal = true;
  const target = tex.canvas;
  target.width = canvas.width;
  target.height = canvas.height;
  target.getContext("2d")!.drawImage(canvas, 0, 0);
  tex.add(false);
  tex.updateChangesAfterEdit();
  return wrapTexture(tex);
}

/* -------------------------------------------------------------------- canvas */

export function refreshCanvas(elements?: Array<{ uuid: string }>): void {
  try {
    if (elements?.length && typeof Canvas?.updateView === "function") {
      const uuids = new Set(elements.map((e) => e.uuid));
      const groups = (Group?.all ?? []).filter((g: any) => uuids.has(g.uuid));
      const expand = (group: any) => {
        for (const child of group.children ?? []) {
          uuids.add(child.uuid);
          if (child.children) expand(child);
        }
      };
      for (const group of groups) expand(group);
      const cubes = (Cube?.all ?? []).filter((c: any) => uuids.has(c.uuid));
      Canvas.updateView({
        elements: cubes,
        groups,
        element_aspects: { geometry: true, uv: true, faces: true, transform: true, visibility: true },
        group_aspects: { transform: true, visibility: true },
        selection: false,
      });
      Canvas.updateAll?.();
      return;
    }
    Canvas?.updateAll?.();
  } catch {
    try {
      Canvas?.updateAll?.();
    } catch {
      /* ignore */
    }
  }
}

/* ------------------------------------------------------------------- formats */

export function currentFormatId(): string | null {
  return Format?.id ?? null;
}

export function listFormats(): Array<{ id: string; name: string; box_uv: boolean | null }> {
  const formats = Formats ?? {};
  return Object.entries(formats)
    .map(([key, value]: [string, any]) => ({
      id: value?.id ?? key,
      name: value?.name ?? value?.display_name ?? value?.id ?? key,
      box_uv: typeof value?.box_uv === "boolean" ? value.box_uv : null,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function hasGeckoLib(): boolean {
  if (!Formats) return false;
  if (Formats.geckolib_model) return true;
  return Object.keys(Formats).some((id) => id.toLowerCase().includes("gecko"));
}

export function createProject(opts: {
  format: string;
  name?: string;
  geometry_name?: string;
  uv_mode?: "box" | "face" | "auto";
  texture_width?: number;
  texture_height?: number;
}): { format: string; name?: string; uv_mode: "box" | "face" } {
  let formatId = opts.format;
  let formatApi = Object.hasOwn(Formats, formatId) ? Formats[formatId] : undefined;
  if (!formatApi && opts.format === "geckolib_model") {
    const hit = Object.keys(Formats ?? {}).find((k) => k.toLowerCase().includes("gecko"));
    if (!hit) throw new CommandError("E_UNSUPPORTED_FORMAT", "GeckoLib is not installed.");
    formatId = hit;
    formatApi = Formats[hit];
  }
  if (!formatApi) throw new CommandError("E_UNSUPPORTED_FORMAT", `Unknown format "${opts.format}".`);
  if (typeof newProject !== "function")
    throw new CommandError("E_BLOCKBENCH_ERROR", "newProject() unavailable in this Blockbench build.");

  const wantsBox = opts.uv_mode === "box" || (opts.uv_mode !== "face" && formatApi.box_uv === true);
  if (opts.uv_mode && opts.uv_mode !== "auto") {
    const supportsChoice = formatApi.optional_box_uv !== false;
    if (
      !supportsChoice &&
      typeof formatApi.box_uv === "boolean" &&
      (opts.uv_mode === "box") !== formatApi.box_uv
    )
      throw new CommandError(
        "E_INVALID_PARAM",
        `Format "${formatId}" does not support uv_mode "${opts.uv_mode}".`,
      );
  }
  if (opts.uv_mode === "box" && formatId === "java_block")
    throw new CommandError("E_INVALID_PARAM", "java_block requires uv_mode 'face'.");

  const before = Project;
  if (newProject(formatApi) === false)
    throw new CommandError("E_BLOCKBENCH_ERROR", "Project creation was cancelled.");
  const created = Project;
  if (!created || created === before)
    throw new CommandError("E_BLOCKBENCH_ERROR", "A new project was not created.");
  if (opts.name) created.name = opts.name;
  if (opts.geometry_name) created.geometry_name = opts.geometry_name;
  created.box_uv = wantsBox;
  if (opts.texture_width) created.texture_width = Math.round(opts.texture_width);
  if (opts.texture_height) created.texture_height = Math.round(opts.texture_height);
  return {
    format: Format?.id ?? formatId,
    name: created.name,
    uv_mode: created.box_uv ? "box" : "face",
  };
}

/* ------------------------------------------------------------------- preview */

// Native screenshotPreview renders synchronously and hands a PNG to its callback.
// Do not pass width/height: Screencam would pad the image to a square.
export function captureView(
  view: string,
  size: number,
  style?: string,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const native = view === "viewport" || view === "display";
  const preview: any = native ? typeof Preview !== "undefined" && Preview.selected : Screencam.NoAAPreview;
  if (!preview || typeof Screencam?.screenshotPreview !== "function")
    throw new CommandError("E_BLOCKBENCH_ERROR", "Requested Blockbench preview unavailable: " + view);
  if (view === "display" && (typeof Modes === "undefined" || !(Modes as any).display))
    throw new CommandError("E_INVALID_PARAM", "Display mode requires an active display slot.");
  const mode = typeof BarItems !== "undefined" ? (BarItems as any).view_mode : null;
  const shading = settings.shading;
  const old = { project: Project.view_mode, button: mode?.value, shading: shading?.value };
  const override = ["unlit", "wireframe", "solid"].includes(style ?? "");
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new CommandError("E_TIMEOUT", "Screenshot timed out.")), 15000);
    try {
      if (override) {
        if (!mode || !shading || !(Canvas as any).updateViewMode)
          throw new CommandError("E_UNSUPPORTED_FORMAT", "View style controls unavailable.");
        mode.value = style === "unlit" ? "textured" : style;
        Project.view_mode = mode.value;
        if (style === "unlit") shading.value = false;
        (Canvas as any).updateViewMode();
      }
      if (!native) {
        const frame = framing(view);
        preview.loadAnglePreset(frame.preset);
        preview.resize(size, size);
        const cam = preview.camOrtho;
        cam.zoom = Math.min(cam.right - cam.left, cam.top - cam.bottom) / frame.span;
        cam.near = 0.01;
        cam.far = Math.max(1000, frame.span * 10 + 128);
        cam.updateProjectionMatrix();
        preview.controls?.update?.();
      }
      const gui = view === "display" && (globalThis as any).DisplayMode?.display_slot === "gui";
      Screencam.screenshotPreview(preview, gui ? (0 as any) : { crop: false }, (url: string) => {
        if (!url?.startsWith("data:image/")) {
          clearTimeout(timer);
          reject(new CommandError("E_BLOCKBENCH_ERROR", "Empty native screenshot."));
          return;
        }
        const image = new Image();
        image.onload = () => {
          clearTimeout(timer);
          resolve({ dataUrl: url, width: image.naturalWidth, height: image.naturalHeight });
        };
        image.onerror = () => {
          clearTimeout(timer);
          reject(new CommandError("E_BLOCKBENCH_ERROR", "Invalid screenshot PNG."));
        };
        image.src = url;
      });
    } catch (e) {
      clearTimeout(timer);
      reject(e);
    } finally {
      // Restore synchronously so user input during PNG decoding is not undone.
      if (override && mode && shading && (Canvas as any).updateViewMode) {
        Project.view_mode = old.project;
        mode.value = old.button;
        shading.value = old.shading;
        (Canvas as any).updateViewMode();
      }
    }
  });
}

/** 视野取景(基于可见几何的世界包围盒),返回官方 AnglePreset */
export function framing(view: string): { preset: AnglePreset; span: number } {
  const cubes: any[] = (Cube?.all ?? []).filter((cube: any) => {
    if (cube.visibility === false) return false;
    let parent = cube.parent;
    let guard = 0;
    while (parent && parent !== "root" && typeof parent !== "string" && guard < 32) {
      if (parent.visibility === false) return false;
      parent = parent.parent;
      guard += 1;
    }
    return true;
  });
  const points: number[][] = [];
  for (const cube of cubes) {
    const mesh = cube.mesh;
    if (mesh?.geometry?.boundingBox && mesh?.matrixWorld) {
      mesh.updateWorldMatrix(true, false);
      const b = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
      points.push(b.min.toArray(), b.max.toArray());
      continue;
    }
    points.push(...boxCorners(cube));
  }
  const min = points.length ? [...points[0]] : [-8, -8, -8];
  const max = points.length ? [...points[0]] : [8, 8, 8];
  for (const point of points)
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], point[i]);
      max[i] = Math.max(max[i], point[i]);
    }
  const center = min.map((v, i) => (v + max[i]) / 2);
  const radius = Math.max(0.01, Math.hypot(...max.map((v, i) => v - center[i])));
  const directions: Record<string, number[]> = {
    north: [0, 0, -1],
    south: [0, 0, 1],
    east: [1, 0, 0],
    west: [-1, 0, 0],
    up: [0, 1, 0.0001],
    down: [0, -1, 0.0001],
    iso: [1, 0.8, 1],
  };
  const dir = directions[view] ?? directions.iso;
  const distance = radius * 4 + 64;
  const length = Math.hypot(dir[0], dir[1], dir[2]);
  return {
    preset: {
      projection: "orthographic",
      position: center.map((v, i) => v + (dir[i] / length) * distance) as ArrayVector3,
      target: center as ArrayVector3,
    },
    span: radius * 2.3,
  };
}

export function showBlockingDialog(opts: { id: string; title: string; message: string; buttons: string[] }) {
  const result = new Promise<{ index: number }>((resolve) => {
    const message = opts.message.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    Blockbench.showMessageBox(
      {
        title: opts.title,
        message,
        buttons: opts.buttons,
        confirm: 0,
        cancel: opts.buttons.length - 1,
      },
      (button: number | string) => resolve({ index: Number(button) }),
    );
  });
  return { result };
}
