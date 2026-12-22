import {
  FACE_NAMES,
  signedExtent,
  composeRotation,
  measureModel,
  rotatePoint,
  type Operation,
  type Vec3,
} from "@bbmcp/shared";
import { getElements, refreshCanvas, requireProject, resolveRefs, snapshotElements, withUndo } from "../bb.js";
import { CommandError } from "../errors.js";
import type { ToolHandler } from "../dispatch.js";

type Draft = {
  uuid?: string;
  id?: string;
  name: string;
  group: boolean;
  parent?: Draft;
  native?: any;
  deleted?: boolean;
  box?: boolean;
};
type Step = { node: Draft; op: Operation["op"]; patch: Record<string, any>; parent?: Draft };
function fail(message: string): never {
  throw new CommandError("E_INVALID_PARAM", message);
}

function resolveTexture(ref: string | false | null) {
  if (typeof ref !== "string") return ref;
  const byId = Texture.all.find((t) => t.uuid === ref);
  if (byId) return byId.uuid;
  const matches = Texture.all.filter((t) => t.name === ref);
  if (matches.length !== 1) fail("Missing or ambiguous texture: " + ref);
  return matches[0].uuid;
}

/** Simulate references, hierarchy and deletions before opening the native undo edit. */
function plan(operations: Operation[]) {
  const nodes: Draft[] = [...Group.all, ...Cube.all].map((el: any) => ({
    native: el,
    uuid: el.uuid,
    name: el.name,
    group: el instanceof Group,
    box: el.box_uv,
  }));
  const ids = new Map(nodes.map((e) => [e.uuid!, e]));
  const names = new Map<string, Set<Draft>>();
  function index(node: Draft) {
    if (!names.has(node.name)) names.set(node.name, new Set());
    names.get(node.name)!.add(node);
  }
  for (const e of nodes) {
    index(e);
    e.parent = ids.get(e.native.parent?.uuid);
  }
  function ref(key: string) {
    const named = names.get(key);
    const byId = ids.get(key);
    if (!byId && named && named.size > 1) fail("Ambiguous name, use UUID or a local id: " + key);
    const node = byId ?? named?.values().next().value;
    if (!node || node.deleted) throw new CommandError("E_NOT_FOUND", "Unknown or deleted element: " + key);
    return node;
  }
  const touched = new Set<Draft>();
  const removed = new Set<Draft>();
  const steps: Step[] = [];
  function remove(node: Draft) {
    if (node.native?.children?.some((c: any) => !(c instanceof Group || c instanceof Cube)))
      fail("Group contains non-cube elements and cannot be deleted by this tool.");
    node.deleted = true;
    names.get(node.name)?.delete(node);
    touched.add(node);
    removed.add(node);
    for (const child of nodes) if (!child.deleted && child.parent === node) remove(child);
  }
  for (const input of operations) {
    const { op, id, ref: key, parent, ...raw } = input as any;
    const create = op === "create_group" || op === "create_cube";
    const patch: any =
      op === "set_face"
        ? { faces: { [raw.face]: Object.fromEntries(Object.entries(raw).filter(([k]) => k !== "face")) } }
        : raw;
    if (id === "root" || (id && (ids.has(id) || names.get(id)?.size)))
      fail("Duplicate or reserved local id: " + id);
    const node: Draft = create
      ? { id, name: raw.name, group: op === "create_group", box: Project.box_uv }
      : ref(key);
    if (op === "delete") {
      remove(node);
      steps.push({ node, op, patch });
      continue;
    }
    if (patch.name === "root" && node.group) fail("The name root is reserved for the outliner root.");
    if (
      node.group &&
      Object.keys(patch).some(
        (k) => !["name", "origin", "rotation", "visibility", "export", "color"].includes(k),
      )
    )
      fail("Group cannot receive cube or face fields: " + node.name);
    if (!node.group) {
      const hasUv = Object.values(patch.faces ?? {}).some((f: any) => f.uv || f.rotation !== undefined);
      if (hasUv && patch.box_uv === undefined) patch.box_uv = false;
      if (patch.box_uv !== undefined) node.box = patch.box_uv;
      if (node.box && hasUv) fail("Explicit face UVs are incompatible with box_uv.");
      if (
        patch.box_uv !== undefined &&
        Format.optional_box_uv === false &&
        Boolean(Format.box_uv) !== patch.box_uv
      )
        fail("This format does not support the requested UV mode.");
      if (create && patch.autouv === undefined) patch.autouv = 0;
      if (hasUv && patch.autouv === undefined) patch.autouv = 0;
      if (patch.texture !== undefined) patch.texture = resolveTexture(patch.texture);
      for (const f of Object.values(patch.faces ?? {}) as any[])
        if (f.texture !== undefined) f.texture = resolveTexture(f.texture);
    }
    const target = parent === "root" || !parent ? undefined : ref(parent);
    if (target && !target.group) fail("Parent is not a group: " + parent);
    if (create || parent !== undefined) {
      let depth = 0;
      for (let p = target; p; p = p.parent)
        if (p === node || ++depth > 512) fail("Cycle or excessive depth in group hierarchy.");
      node.parent = target;
      patch.reparent = true;
    }
    if (create) {
      nodes.push(node);
      if (id) ids.set(id, node);
    } else if (raw.name) {
      names.get(node.name)?.delete(node);
      node.name = raw.name;
    }
    index(node);
    touched.add(node);
    steps.push({ node, op, patch, parent: target });
  }
  return { steps, touched: [...touched], removed };
}

function apply(args: { operations: Operation[]; dry_run?: boolean; undo_label?: string }) {
  requireProject();
  const { steps, touched, removed } = plan(args.operations);
  const created = touched.filter((n) => !n.native && !n.deleted);
  const existing = touched.filter((n) => n.native);
  const updated = existing.filter((n) => !n.deleted).map((n) => n.uuid);
  const deleted = [...removed].filter((n) => n.uuid).map((n) => n.uuid);
  const result = () => ({
    project_id: Project.uuid,
    dry_run: !!args.dry_run,
    operations: steps.length,
    created: created.map((n) => ({
      id: n.id,
      uuid: n.native?.uuid,
      name: n.native?.name ?? n.name,
      type: n.group ? "group" : "cube",
    })),
    updated,
    deleted,
  });
  if (args.dry_run) return result();
  const label = args.undo_label ?? "Luzzi: edit elements";
  return withUndo(
    {
      elements: existing.filter((n) => !n.group).map((n) => n.native),
      groups: existing.filter((n) => n.group).map((n) => n.native),
      outliner: true,
    },
    label,
    (track) => {
      for (const { node, op, patch, parent } of steps) {
        if (op === "delete") {
          node.native.remove(false);
          continue;
        }
        const { faces, texture, reparent, ...attrs } = patch;
        if (!node.native) {
          const element = node.group ? new Group(attrs) : new Cube(attrs);
          node.native = element;
          track.addElements([element]);
          // OutlinerNode.init registers the UUID and root entry before adding
          // to Project.elements. A failed init can otherwise escape native undo.
          try {
            element.init();
          } catch (error) {
            element.remove(false);
            throw error;
          }
        }
        const native = node.native;
        if (reparent) native.addTo(parent?.native ?? "root");
        Object.assign(native, attrs);
        if (!node.group) {
          if (attrs.autouv && !native.box_uv) native.mapAutoUV?.();
          for (const direction of FACE_NAMES) {
            const face = native.faces[direction];
            if (texture !== undefined) face.texture = texture;
            if (faces?.[direction]) Object.assign(face, faces[direction]);
          }
        }
      }
      refreshCanvas(touched.filter((n) => !n.deleted).map((n) => n.native));
      return { ...result(), undo_label: label };
    },
  );
}

const ZERO: Vec3 = [0, 0, 0];
const v3 = (map: (i: number) => number) => [map(0), map(1), map(2)] as Vec3;
function transform(args: any, duplicate: boolean) {
  requireProject();
  const data = getElements({});
  const rows: any[] = [...data.groups, ...data.cubes];
  const byId = new Map(rows.map((x) => [x.uuid, x]));
  const requested = new Set<any>(resolveRefs(rows, args.refs)!.map((id) => byId.get(id)));
  const roots = [...requested].filter((x) => {
    for (let p = byId.get(x.parent); p; p = byId.get(p.parent)) if (requested.has(p)) return false;
    return true;
  });
  const pivot: Vec3 = args.pivot ?? ZERO;
  const scale: Vec3 = args.scale ?? [1, 1, 1];
  if (scale.some((x) => x <= 0)) fail("Scale components must be positive. Use mirror for reflection.");
  const uniform = scale.every((x) => x === scale[0]);
  const axis = ["x", "y", "z"].indexOf(args.mirror);
  const mirror = (p: Vec3) => v3((i) => (i === axis ? 2 * pivot[i] - p[i] : p[i]));
  const operations: Operation[] = [];
  const reserved = new Set(rows.flatMap((n) => [n.name, n.uuid]));
  for (let k = 1; k <= (args.count ?? 1); k++)
    for (const root of roots) {
      const delta = v3((i) => (args.offset ?? args.translate ?? ZERO)[i] * k);
      const angles = v3((i) => (args.rotate ?? ZERO)[i] * k);
      const anchor = mirror(root.origin);
      const moved = rotatePoint(
        v3((i) => pivot[i] + (anchor[i] - pivot[i]) * scale[i]),
        pivot,
        angles,
      );
      const shift = (p: Vec3) => {
        const q = mirror(p);
        return v3((i) => moved[i] + delta[i] + (q[i] - anchor[i]) * scale[i]);
      };
      function visit(node: any, parent: string) {
        if (!node) fail("Subtree has unsupported non-cube elements.");
        if (!uniform && node.inflate) fail("Non-uniform scaling cannot preserve a single inflate value.");
        if (!uniform && node.rotation.some((a: number) => a !== 0))
          fail("Non-uniform scaling would shear this subtree.");
        if (operations.length >= 10000) fail("More than 10000 affected elements. Split the selection.");
        let id = "copy_" + operations.length;
        while (reserved.has(id)) id += "_";
        reserved.add(id);
        const rotation = v3((i) => (axis < 0 || axis === i ? node.rotation[i] : -node.rotation[i]));
        const patch: any = duplicate
          ? {
              op: node.from ? "create_cube" : "create_group",
              id,
              parent,
              name: node.name + (args.suffix ?? "_copy") + ((args.count ?? 1) > 1 ? k : ""),
              visibility: node.visibility,
              color: node.color,
              export: node.export,
            }
          : { op: "update", ref: node.uuid };
        patch.origin = shift(node.origin);
        patch.rotation = node === root && angles.some(Boolean) ? composeRotation(rotation, angles) : rotation;
        if (node.from) {
          const from = shift(node.from),
            to = shift(node.to);
          if (axis >= 0) [from[axis], to[axis]] = [to[axis], from[axis]];
          Object.assign(patch, { from, to, inflate: node.inflate * (uniform ? scale[0] : 1) });
          if (duplicate || axis >= 0) {
            const faces = JSON.parse(JSON.stringify(node.faces));
            if (axis >= 0) {
              const [a, b] = [
                ["west", "east"],
                ["up", "down"],
                ["north", "south"],
              ][axis];
              [faces[a], faces[b]] = [faces[b], faces[a]];
              for (const [key, f] of Object.entries(faces) as [string, any][]) {
                const flipX = key === "up" || key === "down" ? axis === 0 : axis !== 1;
                const i = flipX !== (f.rotation % 180 !== 0) ? 0 : 1;
                [f.uv[i], f.uv[i + 2]] = [f.uv[i + 2], f.uv[i]];
                if (f.cullface === a) f.cullface = b;
                else if (f.cullface === b) f.cullface = a;
              }
            }
            if (node.box_uv)
              for (const f of Object.values(faces) as any[]) {
                delete f.uv;
                delete f.rotation;
              }
            Object.assign(patch, {
              faces,
              stretch: node.stretch,
              box_uv: node.box_uv,
              uv_offset: node.uv_offset ?? undefined,
              autouv: 0,
              mirror_uv: node.box_uv && axis === 0 ? !node.mirror_uv : node.mirror_uv,
              shade: node.shade,
              rescale: node.rescale,
            });
          }
        }
        operations.push(patch);
        for (const uuid of node.children ?? []) visit(byId.get(uuid), id);
      }
      visit(root, args.parent ?? root.parent ?? "root");
    }
  return apply({
    operations,
    dry_run: args.dry_run,
    undo_label: duplicate ? "Duplicate elements" : "Transform elements",
  });
}

export const geometryTools: Record<string, ToolHandler> = {
  apply_operations: apply,
  transform_elements: (args) => transform(args, false),
  duplicate_elements: (args) => transform(args, true),
  measure_model: (args) => {
    requireProject();
    const snapshot = snapshotElements();
    const measured = measureModel(snapshot, resolveRefs(snapshot, args.refs));
    const cubes = snapshot.filter((e) => e.type === "cube");
    return {
      ...measured,
      project_counts: {
        groups: snapshot.length - cubes.length,
        cubes: cubes.length,
        rotated: cubes.filter((c) => c.rotation.some(Boolean)).length,
        planes: cubes.filter((c) => signedExtent(c).filter((v) => v === 0).length === 1).length,
        inverted: cubes.filter((c) => signedExtent(c).some((v) => v < 0)).length,
      },
    };
  },
};
