/** The exposed API. No hidden aliases, workflows or model scoring. */
import { z } from "zod";
import {
  number as n,
  size,
  name,
  vec2,
  vec3,
  rect,
  face,
  faceRef,
  operation,
  paintOpSchema,
} from "./contracts.js";
import { DEFAULTS, VIEW_PRESETS } from "./protocol.js";
import { zodToJsonSchemaSafe } from "./schema.js";
export { zodToJsonSchemaSafe };

const opt = name.optional(),
  flag = z.boolean().optional();
const names = z.array(name).min(1);
const axis = z.enum(["x", "y", "z"]);
const edge = n.int().min(16).max(DEFAULTS.screenshotMaxEdgeCap).optional();
const meta = { name: opt, geometry_name: opt, texture_width: size.optional(), texture_height: size.optional() };
const io = { path: name, overwrite: flag };
const modelType = z.enum(["project", "java_block"]);
const uvMode = z.enum(["box", "face", "auto"]).optional();
const tex = { texture: opt };
const crop = { face: faceRef.optional(), rect: rect.optional() };
const page = { offset: n.int().nonnegative().optional(), limit: n.int().min(1).max(5000).optional() };
const project = {
  project_id: name
    .describe("Optional active project UUID guard. Summary and element reads also accept inactive tabs.")
    .optional(),
};

export type ToolSpec = {
  name: string;
  group: string;
  description: string;
  params: z.ZodTypeAny;
  mutation: boolean;
};
const specs: ToolSpec[] = [];
function tool(group: string, id: string, description: string, shape: z.ZodRawShape = {}, mutation = false) {
  specs.push({ group, name: id, description, params: z.object(shape).strict(), mutation });
}

tool("project", "health", "Server, Blockbench version, active project and supported operations.");
tool("project", "list_formats", "Installed model formats, codecs and UV capabilities.");
tool("project", "list_projects", "Open tabs with stable UUIDs, format, name and active state.");
tool("project", "switch_project", "Select an existing tab by UUID.", { project_id: name }, true);
tool(
  "project",
  "create_project",
  "Create a new tab. Texture dimensions are UV canvas units.",
  { format: name, uv_mode: uvMode, ...meta },
  true,
);
tool(
  "project",
  "open_project",
  "Read a scoped .bbmodel or Java block JSON into a new tab. No overwrite.",
  { path: name, codec: modelType.optional() },
  true,
);
tool(
  "project",
  "get_project_summary",
  "Project metadata, counts and optional outliner. Does not switch tabs.",
  { ...project, outliner: flag },
);
tool(
  "project",
  "set_project_meta",
  "Edit metadata or resize the UV coordinate system while keeping atlas pixels.",
  { ...project, ...meta },
  true,
);
tool(
  "project",
  "get_elements",
  "Groups and cubes with signed coordinates, pivots, per-face UVs, rotations and texture UUIDs. Optional paging.",
  { ...project, refs: names.optional(), ...page },
);
tool(
  "project",
  "get_model_json",
  "Compile a project (.bbmodel), Java block or active JSON codec in memory. The project includes PNGs by default. Java bitmaps=true adds a separate resource-to-PNG map.",
  { ...project, codec: z.enum(["project", "java_block", "active"]).optional(), bitmaps: flag },
);
tool(
  "project",
  "apply_model_json",
  "Import project or Java JSON into a new tab (default), or merge via native undo in the active tab. External images require a scoped file.",
  {
    ...project,
    mode: z.enum(["new", "merge"]).optional(),
    codec: modelType,
    model: z.record(z.unknown()),
    bitmaps: z.record(name).optional(),
    name: opt,
    dry_run: flag,
  },
  true,
);
tool(
  "project",
  "save_project",
  "Save a .bbmodel copy including textures in the approved directory.",
  { ...project, ...io },
  true,
);
tool(
  "project",
  "export_model",
  "Write a scoped export using an installed codec (defaults to active format).",
  { ...project, ...io, codec: opt, options: z.record(z.unknown()).optional() },
  true,
);
tool(
  "project",
  "project_scope",
  "Inspect, request or revoke the user-approved file directory for this session.",
  { action: z.enum(["get", "request", "revoke"]), path: opt, reason: opt },
  true,
);

tool(
  "geometry",
  "apply_operations",
  "Ordered create_group, create_cube, update, set_face and delete operations in one undo. Reference UUIDs, unique names or earlier local ids. Parent root detaches. texture=null disables a face, false clears its assignment. dry_run validates without writing.",
  { ...project, operations: z.array(operation).min(1).max(10000), undo_label: opt, dry_run: flag },
  true,
);
tool(
  "geometry",
  "transform_elements",
  "Transform subtrees in parent space. Angles in degrees. A mirror reflects in place about pivot along the named axis.",
  {
    ...project,
    refs: names,
    translate: vec3.optional(),
    rotate: vec3.optional(),
    scale: vec3.optional(),
    pivot: vec3.optional(),
    mirror: axis.optional(),
    dry_run: flag,
  },
  true,
);
tool(
  "geometry",
  "duplicate_elements",
  "Copy entire cube/group subtrees, preserving face data. count counts copies. offset and rotate are per-copy steps around pivot. Optional mirror.",
  {
    ...project,
    refs: names,
    count: n.int().min(1).max(512).optional(),
    offset: vec3.optional(),
    rotate: vec3.optional(),
    pivot: vec3.optional(),
    mirror: axis.optional(),
    parent: opt,
    suffix: opt,
    dry_run: flag,
  },
  true,
);
tool(
  "geometry",
  "measure_model",
  "World bounds, dimensions and volume statistics, optionally restricted to named subtrees.",
  { ...project, refs: names.optional() },
);

tool(
  "analysis",
  "check_model",
  "Technical findings with severity and evidence. auto follows project format. Profiles and per-code severity overrides never change geometry.",
  {
    ...project,
    profile: z.enum(["auto", "minecraft", "generic", "solid"]).optional(),
    rules: z.record(z.enum(["off", "info", "warn", "error"])).optional(),
    ...page,
  },
);
tool(
  "analysis",
  "analyze_texel_density",
  "Measure actual per-face texels per local model unit. Separates patterned, solid, transparent and unknown samples. Optional expected density, relative tolerance, seam phase and frame index.",
  {
    ...project,
    refs: names.optional(),
    expected: n.positive().optional(),
    tolerance: n.min(0).max(1).optional(),
    frame: n.int().nonnegative().optional(),
    include_hidden: flag,
    seams: flag,
    sample: flag,
    detail: z.enum(["summary", "issues", "all"]).optional(),
    ...page,
  },
);

tool(
  "uv",
  "get_uv_layout",
  "UV units, shared regions and partial overlap by texture. Specify texture for a multi-atlas PNG.",
  {
    ...project,
    ...page,
    cubes: names.optional(),
    include_overlaps: flag,
    image: flag,
    ...tex,
    max_edge: edge,
    labels: flag,
  },
);
tool(
  "uv",
  "edit_uv",
  "Auto-map or pack cubes, or transform explicit faces. Texture filters existing faces. Packing repositions UVs without moving pixels.",
  {
    ...project,
    action: z.enum(["auto", "pack", "transform"]),
    cubes: names.optional(),
    mode: uvMode,
    ...tex,
    padding: n.int().min(0).optional(),
    auto_resize: flag,
    preserve_others: flag,
    power_of_two: flag,
    max_size: size.optional(),
    faces: z.array(faceRef).min(1).optional(),
    translate: vec2.optional(),
    scale: vec2.optional(),
    pivot: vec2.optional(),
    rotate: z.enum(["0", "90", "180", "270"]).optional(),
    clamp_to_texture: flag,
  },
  true,
);

tool("texture", "list_textures", "Texture IDs, bitmap and UV sizes and animation frame information.", project);
tool(
  "texture",
  "ensure_texture",
  "Find or create a texture by name without replacing its pixels.",
  { ...project, name, width: size.optional(), height: size.optional(), fill: opt },
  true,
);
tool(
  "texture",
  "assign_texture",
  "Assign a texture to cubes or selected faces.",
  { ...project, texture: name, cubes: names, faces: z.array(face).min(1).optional() },
  true,
);
tool(
  "texture",
  "get_texture",
  "Read an atlas PNG, face, or [x,y,width,height] pixel region. Output as image, RGBA hex rows or revision only.",
  {
    ...project,
    ...tex,
    ...crop,
    output: z.enum(["image", "pixels", "revision"]).optional(),
    max_edge: edge,
    frame: n.int().nonnegative().optional(),
  },
);
tool(
  "texture",
  "edit_texture",
  "Apply ordered pixel edits to a single bitmap in one undo step. Each edit targets the atlas, a face or a [x,y,width,height] region. Coordinates are local pixel indices. null clears a pixel.",
  {
    ...project,
    ...tex,
    expected_revision: opt,
    frame: n.int().nonnegative().optional(),
    edits: z.array(z.object({ ...crop, ops: z.array(paintOpSchema).min(1) }).strict()).min(1),
  },
  true,
);
tool("texture", "analyze_texture", "Color counts, transparency and revision of an atlas or face.", {
  ...project,
  ...tex,
  ...crop,
  max_colors: n.int().min(1).max(4096).optional(),
  frame: n.int().nonnegative().optional(),
});
tool(
  "texture",
  "resize_texture",
  "Nearest-neighbor bitmap resize. Optionally rescale the project UV canvas and coordinates.",
  { ...project, ...tex, width: size, height: size, rescale_uvs: flag },
  true,
);
tool(
  "texture",
  "texture_png",
  "Import or export a scoped PNG. Import leaves UV coordinates unchanged by default.",
  { ...project, ...io, ...tex, action: z.enum(["import", "export"]), name: opt, expected_revision: opt },
  true,
);

tool(
  "view",
  "capture_views",
  "Native selected viewport by default. Set views for framed orthographic shots. display uses an active slot or temporarily previews a specified slot. Optional unlit, solid or wireframe render.",
  {
    ...project,
    mode: z.enum(["viewport", "orthographic", "display", "unlit", "solid", "wireframe"]).optional(),
    slot: z
      .enum([
        "gui",
        "firstperson_righthand",
        "firstperson_lefthand",
        "thirdperson_righthand",
        "thirdperson_lefthand",
        "head",
        "ground",
        "fixed",
      ])
      .optional(),
    views: z.array(z.enum(VIEW_PRESETS)).min(1).max(7).optional(),
    max_edge: edge,
    format: z.enum(["png", "jpeg"]).optional(),
    quality: n.int().min(1).max(100).optional(),
    silhouette: flag,
  },
);
tool(
  "view",
  "set_camera_angle",
  "Change only the selected preview camera, by preset or by position and target.",
  { ...project, preset: z.enum(VIEW_PRESETS).optional(), position: vec3.optional(), target: vec3.optional() },
  true,
);
tool(
  "view",
  "reference_images",
  "Manage session reference images. Compare returns silhouette overlap and a composite image.",
  {
    ...project,
    action: z.enum(["load", "list", "get", "clear", "compare"]),
    name: opt,
    path: opt,
    data_url: opt,
    id: opt,
    view: z.enum(VIEW_PRESETS).optional(),
    alpha_threshold: n.int().min(0).max(255).optional(),
  },
  true,
);
tool("history", "undo", "Undo one editor edit in the active tab.", project, true);
tool("history", "redo", "Redo one editor edit in the active tab.", project, true);

export const TOOL_SPECS: Record<string, ToolSpec> = Object.fromEntries(specs.map((s) => [s.name, s]));
export const TOOL_NAMES = specs.map((s) => s.name);
export const TOOL_GROUPS = [...new Set(specs.map((s) => s.group))];
export function listToolsPayload() {
  return specs.map(({ name, description, params }) => ({
    name,
    description,
    inputSchema: zodToJsonSchemaSafe(params),
  }));
}
