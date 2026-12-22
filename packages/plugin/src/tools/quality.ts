import {
  analyzeTexelDensity,
  inspectModel,
  RULES,
  FACE_NAMES,
  type Sheet,
  type SurfaceNode,
} from "@bbmcp/shared";
import { requireProject, resolveRefs, snapshotElements } from "../bb.js";
import { CommandError } from "../errors.js";
import type { ToolHandler } from "../dispatch.js";

export function resolvedTexture(face: any): string | null | false {
  if (face.texture === null) return null;
  const resolved = face.getTexture?.();
  return resolved?.uuid ?? face.texture?.uuid ?? face.texture ?? false;
}

export function textureSheet(tex: any, frame?: number): Sheet {
  let rgba: Uint8ClampedArray | undefined;
  let attempted = false;
  const width = tex.width || tex.canvas?.width;
  const height = tex.height || tex.canvas?.height;
  const frames = tex.frameCount || 1;
  return {
    id: tex.uuid,
    width,
    height,
    frames,
    frame: frames === 1 ? 0 : (frame ?? tex.currentFrame ?? 0),
    uvWidth: tex.getUVWidth?.() ?? (Format.per_texture_uv_size ? tex.uv_width : Project.texture_width),
    uvHeight: tex.getUVHeight?.() ?? (Format.per_texture_uv_size ? tex.uv_height : Project.texture_height),
    pixels: () => {
      if (attempted) return rgba;
      attempted = true;
      if (tex.error || width * height > 16777216) return;
      try {
        const canvas = tex.canvas ?? tex.getCanvas?.();
        if (canvas?.width === width && canvas.height === height)
          rgba = canvas.getContext("2d")?.getImageData(0, 0, width, height).data;
        return rgba;
      } catch {
        return undefined;
      }
    },
  };
}

function snapshot(frame?: number) {
  requireProject();
  const nodes: SurfaceNode[] = snapshotElements();
  const cubes = new Map(Cube.all.map((c) => [c.uuid, c]));
  for (const node of nodes) {
    const cube = cubes.get(node.uuid);
    if (!cube) continue;
    node.faces = {};
    for (const dir of FACE_NAMES) {
      const f = cube.faces[dir];
      if (f)
        node.faces[dir] = { uv: f.uv, rotation: f.rotation, enabled: f.enabled, texture: resolvedTexture(f) };
    }
  }
  return { nodes, sheets: Texture.all.map((t) => textureSheet(t, frame)) };
}

export const qualityTools: Record<string, ToolHandler> = {
  check_model: (args) => {
    const { nodes, sheets } = snapshot();
    for (const rule of Object.keys(args.rules ?? {}))
      if (!Object.hasOwn(RULES, rule))
        throw new CommandError("E_INVALID_PARAM", "Unknown rule: " + rule, { available: Object.keys(RULES) });
    const profile =
      args.profile && args.profile !== "auto"
        ? args.profile
        : /java_block|bedrock|geckolib|modded_entity/.test(Format.id)
          ? "minecraft"
          : "generic";
    return { project_id: Project.uuid, ...inspectModel(nodes, sheets, { ...args, profile }) };
  },
  analyze_texel_density: (args) => {
    const { nodes, sheets } = snapshot(args.frame);
    return {
      project_id: Project.uuid,
      ...analyzeTexelDensity(nodes, sheets, { ...args, refs: resolveRefs(nodes, args.refs) }),
    };
  },
};
