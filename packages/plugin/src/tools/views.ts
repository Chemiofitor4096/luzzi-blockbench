/** 渲染 / 视角工具 —— 让模型真的"看"到自己的工作 */
import { DEFAULTS, silhouetteBounds, silhouetteFromRgba } from "@bbmcp/shared";
import { CommandError } from "../errors.js";
import { requireProject } from "../bb.js";
import { captureView, framing } from "../host.js";
import type { ToolHandler } from "../dispatch.js";

async function loadImage(dataUrl: string): Promise<Image> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new CommandError("E_BLOCKBENCH_ERROR", "Cannot decode captured image."));
    image.src = dataUrl;
  });
}

export async function silhouetteOf(
  dataUrl: string,
  alphaThreshold = 8,
  luminanceThreshold = 245,
): Promise<{
  mask: Uint8Array;
  width: number;
  height: number;
  dataUrl: string;
}> {
  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth || 64;
  canvas.height = image.naturalHeight || 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new CommandError("E_BLOCKBENCH_ERROR", "No 2d context for silhouette analysis.");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const silhouette = silhouetteFromRgba(
    data.data,
    canvas.width,
    canvas.height,
    alphaThreshold,
    luminanceThreshold,
  );
  return { ...silhouette, dataUrl };
}

// Switching into display mode causes Blockbench to clear the selection.
// Only an explicit slot request can do this. Capture and restore in the same
// JavaScript turn so a delayed image decode cannot override later user input.
function displaySlot(slot: string, max: number) {
  const bb = globalThis as any;
  const display = bb.DisplayMode;
  const modes = bb.Modes;
  if (!Format.display_mode || !display?.load || !modes?.options?.display?.select)
    throw new CommandError("E_UNSUPPORTED_FORMAT", "Display settings are unavailable in this format.");
  const previous = modes.selected;
  const oldSlot = display.display_slot;
  const tab = Project as any;
  const active = Boolean(modes.display);
  if (active && slot === oldSlot) return captureView("display", max);
  if (!active && !modes.edit)
    throw new CommandError("E_INVALID_PARAM", "Temporary display previews require Edit or Display mode.");
  if (bb.Preview.split_screen?.enabled || bb.Undo.current_save)
    throw new CommandError(
      "E_INVALID_PARAM",
      "Finish the current edit and use a single viewport for a temporary display preview.",
    );
  const before = bb.Preview.selected;
  const camera = before.camera.position.clone(),
    target = before.controls.target.clone(),
    zoom = before.camera.zoom;
  const selected = [...(bb.Outliner.selected ?? [])],
    groups = [...(bb.Group.multi_selected ?? [])];
  const existing = new Set(Object.keys(tab.display_settings));
  const oldTool = bb.Toolbox?.selected;
  try {
    if (!active) modes.options.display.select();
    display.load(slot);
    return captureView("display", max);
  } finally {
    if (active) display.load(oldSlot);
    else {
      previous.select();
      display.display_slot = oldSlot;
      if (oldTool && oldTool !== bb.Toolbox?.selected) oldTool.select();
      for (const e of selected) e.markAsSelected?.();
      for (const g of groups) g.multiSelect?.();
      bb.updateSelection?.();
    }
    before.camera.position.copy(camera);
    before.controls.target.copy(target);
    before.camera.zoom = zoom;
    before.camera.updateProjectionMatrix();
    before.controls.update();
    for (const key of [slot, oldSlot]) if (!existing.has(key)) delete tab.display_settings[key];
  }
}

export const viewTools: Record<string, ToolHandler> = {
  capture_views: async (args) => {
    requireProject();
    const tab = Project;
    const mode = args.mode ?? (args.slot ? "display" : args.views ? "orthographic" : "viewport");
    if (args.slot && mode !== "display")
      throw new CommandError("E_INVALID_PARAM", "slot requires display mode.");
    if (["viewport", "display"].includes(mode) && args.views)
      throw new CommandError(
        "E_INVALID_PARAM",
        "Named views use a framed camera. Omit views for the current viewport.",
      );
    const views: string[] =
      args.views ??
      (mode === "orthographic"
        ? ["iso", "north", "east", "south"]
        : [mode === "display" ? "display" : "viewport"]);
    const max = args.max_edge ?? DEFAULTS.screenshotMaxEdge,
      out = [];
    for (const view of views) {
      if (Project !== tab) throw new CommandError("E_INVALID_PARAM", "Project changed during capture.");
      const raw = await (args.slot ? displaySlot(args.slot, max) : captureView(view, max, mode));
      const shot = await compressImage(
        raw,
        args.format ?? DEFAULTS.screenshotFormat,
        (args.quality ?? DEFAULTS.screenshotQuality) / 100,
        max,
      );
      let silhouette;
      if (args.silhouette) {
        const data = await silhouetteOf(raw.dataUrl);
        const pixels = data.mask.reduce((sum, v) => sum + v, 0);
        silhouette = {
          bounds: silhouetteBounds(data),
          foreground_pixels: pixels,
          source_width: data.width,
          source_height: data.height,
          coverage: pixels / (data.width * data.height),
        };
      }
      out.push({
        view,
        width: shot.width,
        height: shot.height,
        mime: shot.dataUrl.split(";")[0].slice(5),
        data_url: shot.dataUrl,
        silhouette,
      });
    }
    return { project_id: tab.uuid, mode, slot: args.slot, views: out };
  },
  set_camera_angle: (args) => {
    requireProject();
    const preview: any = Preview.selected;
    if (!preview) throw new CommandError("E_NOT_FOUND", "No selected preview.");
    if (args.preset) {
      if (args.position || args.target)
        throw new CommandError("E_INVALID_PARAM", "Choose a preset or explicit coordinates.");
      const frame = framing(args.preset);
      preview.loadAnglePreset(frame.preset);
      const cam = preview.camOrtho;
      cam.zoom = Math.min(cam.right - cam.left, cam.top - cam.bottom) / frame.span;
      cam.updateProjectionMatrix();
    } else {
      if (!args.position) throw new CommandError("E_INVALID_PARAM", "Missing camera position.");
      preview.camera.position.fromArray(args.position);
      preview.controls.target.fromArray(args.target ?? [0, 0, 0]);
    }
    preview.controls.update();
    preview.render();
    return {
      preview: preview.id,
      position: preview.camera.position.toArray(),
      target: preview.controls.target.toArray(),
    };
  },
};

async function compressImage(
  source: { dataUrl: string; width: number; height: number },
  format: "png" | "jpeg",
  quality: number,
  maxEdge: number,
): Promise<{ dataUrl: string; width: number; height: number }> {
  if (
    Math.max(source.width, source.height) <= maxEdge &&
    format === "png" &&
    source.dataUrl.startsWith("data:image/png")
  )
    return source;
  const image = await loadImage(source.dataUrl);
  const canvas = document.createElement("canvas");
  const width = image.naturalWidth || source.width;
  const height = image.naturalHeight || source.height;
  const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return source;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return {
    dataUrl: format === "jpeg" ? canvas.toDataURL("image/jpeg", quality) : canvas.toDataURL("image/png"),
    width: canvas.width,
    height: canvas.height,
  };
}
