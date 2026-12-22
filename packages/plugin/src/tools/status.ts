import {
  PROTOCOL_VERSION,
  PROTOCOL_VERSION_MCP,
  PROTOCOL_NAME,
  TOOL_NAMES,
  MIN_BLOCKBENCH_VERSION,
  isBlockbenchSupported,
} from "@bbmcp/shared";
import { PLUGIN_VERSION } from "../version.js";
import { CommandError } from "../errors.js";
import { currentFormatId, listFormats, listTextures } from "../host.js";
import { getElements, projectSummary, requireProject, resolveUvMode } from "../bb.js";
import type { ToolHandler } from "../dispatch.js";

function projects(): any[] {
  return typeof ModelProject !== "undefined" && ModelProject.all ? ModelProject.all : Project ? [Project] : [];
}

function lookup(id?: string) {
  const project = id ? projects().find((tab) => tab.uuid === id) : Project;
  if (!project)
    throw new CommandError("E_NOT_FOUND", id ? "Unknown project UUID: " + id : "No active project.");
  return project;
}

function history(action: "undo" | "redo") {
  requireProject();
  const undo = Undo as any;
  if (undo.current_save) throw new CommandError("E_BLOCKBENCH_ERROR", "An edit is in progress.");
  const index = undo.index;
  undo[action](false);
  return { action, changed: index == null ? null : index !== undo.index, project_id: Project.uuid };
}

export const statusTools: Record<string, ToolHandler> = {
  health: () => ({
    server: PROTOCOL_NAME,
    plugin_version: PLUGIN_VERSION,
    tool_count: TOOL_NAMES.length,
    protocol_version: PROTOCOL_VERSION,
    mcp_protocol_version: PROTOCOL_VERSION_MCP,
    blockbench_version: Blockbench.version,
    blockbench_supported: isBlockbenchSupported(Blockbench.version),
    min_blockbench_version: MIN_BLOCKBENCH_VERSION,
    project_id: Project?.uuid ?? null,
    project_open: Boolean(Project),
    format: currentFormatId(),
    uv_mode: Project ? resolveUvMode() : null,
    capabilities: [
      "geometry",
      "textures",
      "texel_density",
      "project_tabs",
      "model_json",
      "file_scope",
      ...(typeof Screencam !== "undefined" && typeof Screencam.screenshotPreview === "function"
        ? ["screenshots"]
        : []),
    ],
  }),
  list_formats: () => ({
    formats: listFormats().map((item) => ({
      ...item,
      optional_box_uv: !!Formats[item.id]?.optional_box_uv,
      per_texture_uv_size: !!Formats[item.id]?.per_texture_uv_size,
    })),
    codecs: Object.keys(Codecs).filter((id) => typeof (Codecs as any)[id]?.compile === "function"),
  }),
  list_projects: () => ({
    active_id: Project?.uuid ?? null,
    projects: projects().map((tab) => ({
      project_id: tab.uuid,
      name: tab.name,
      format: tab.format?.id,
      active: tab === Project,
      saved: tab.saved,
    })),
  }),
  switch_project: ({ project_id }) => {
    const tab = lookup(project_id);
    if (tab !== Project && (typeof tab.select !== "function" || tab.select() === false || Project !== tab))
      throw new CommandError(
        "E_BLOCKBENCH_ERROR",
        "Blockbench could not activate this project. Check for locked tabs.",
      );
    return projectSummary(tab, false);
  },
  get_project_summary: ({ project_id, outliner }) => projectSummary(lookup(project_id), outliner !== false),
  get_elements: (args) => getElements(args, lookup(args.project_id)),
  list_textures: () => {
    requireProject();
    return {
      textures: listTextures().map(({ uuid, name, width, height, raw: t }) => ({
        uuid,
        name,
        width,
        height,
        uv_width: t.getUVWidth?.() ?? Project.texture_width,
        uv_height: t.getUVHeight?.() ?? Project.texture_height,
        frame_count: t.frameCount || 1,
        frame_height: t.display_height || height,
        current_frame: t.currentFrame ?? 0,
      })),
    };
  },
  undo: () => history("undo"),
  redo: () => history("redo"),
};
