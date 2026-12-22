import { z } from "zod";

export const number = z.number().finite();
export const size = number.int().min(1).max(8192);
export const name = z.string().min(1);
export const vec2 = z.tuple([number, number]);
export const vec3 = z.tuple([number, number, number]);
export const rect = z.tuple([number, number, number, number]);
export const face = z.enum(["north", "south", "east", "west", "up", "down"]);
export const faceRef = z.object({ cube: name, face }).strict();
const bool = z.boolean().optional();
const turn = z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]);
export const surface = z
  .object({
    uv: rect.optional(),
    rotation: turn.optional(),
    texture: z.union([name, z.literal(false), z.null()]).optional(),
    cullface: z.union([face, z.literal("")]).optional(),
    tint: number.int().optional(),
    material_name: z.string().optional(),
    enabled: bool,
  })
  .strict();
const node = {
  parent: name.optional(),
  origin: vec3.optional(),
  rotation: vec3.optional(),
  visibility: bool,
  export: bool,
  color: number.int().nonnegative().optional(),
};
const cube = {
  stretch: vec3.optional(),
  inflate: number.optional(),
  box_uv: bool,
  uv_offset: vec2.optional(),
  mirror_uv: bool,
  autouv: number.int().min(0).max(2).optional(),
  shade: bool,
  rescale: bool,
  texture: z.union([name, z.literal(false), z.null()]).optional(),
  faces: z
    .object({
      north: surface.optional(),
      south: surface.optional(),
      east: surface.optional(),
      west: surface.optional(),
      up: surface.optional(),
      down: surface.optional(),
    })
    .strict()
    .optional(),
};
export const operation = z.discriminatedUnion("op", [
  z.object({ op: z.literal("create_group"), id: name.optional(), name, ...node }).strict(),
  z
    .object({ op: z.literal("create_cube"), id: name.optional(), name, ...node, ...cube, from: vec3, to: vec3 })
    .strict(),
  z
    .object({
      op: z.literal("update"),
      ref: name,
      name: name.optional(),
      ...node,
      ...cube,
      from: vec3.optional(),
      to: vec3.optional(),
    })
    .strict(),
  z.object({ op: z.literal("set_face"), ref: name, face, ...surface.shape }).strict(),
  z.object({ op: z.literal("delete"), ref: name }).strict(),
]);
export type Operation = z.infer<typeof operation>;

const color = name.nullable();
const xy = { x: number.int(), y: number.int() };
export const paintOpSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("fill"), color }).strict(),
  z.object({ type: z.literal("rect"), ...xy, width: size, height: size, color }).strict(),
  z.object({ type: z.literal("ellipse"), ...xy, width: size, height: size, color }).strict(),
  z
    .object({
      type: z.literal("line"),
      ...xy,
      x2: number.int(),
      y2: number.int(),
      width: size.optional(),
      color,
    })
    .strict(),
  z.object({ type: z.literal("pixels"), pixels: z.array(z.object({ ...xy, color }).strict()).min(1) }).strict(),
  z.object({ type: z.literal("grid"), rows: z.array(name).min(1), palette: z.record(color) }).strict(),
  z
    .object({ type: z.literal("replace"), from: name, to: color, tolerance: number.min(0).max(255).optional() })
    .strict(),
  z
    .object({
      type: z.literal("flood"),
      ...xy,
      color,
      tolerance: number.min(0).max(255).optional(),
      diagonal: bool,
    })
    .strict(),
  z.object({ type: z.literal("copy"), source: faceRef, flip_x: bool, flip_y: bool }).strict(),
  z
    .object({
      type: z.literal("transform"),
      operation: z.enum(["flip_x", "flip_y", "rotate_90", "rotate_180", "rotate_270"]),
    })
    .strict(),
]);
export type PaintOp = z.infer<typeof paintOpSchema>;
