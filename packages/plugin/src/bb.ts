/** Blockbench 元素/工程读写助手(薄,只做数据搬运;判断逻辑在 shared 的纯函数里) */
import { resolveUvModeFromHints, type ElementSnapshot, type UvMode, type Vec3 } from "@bbmcp/shared";
import { CommandError } from "./errors.js";
import { currentFormatId, findTexture, refreshCanvas, withUndo } from "./host.js";

export function requireProject(): void {
  if (!Project) throw new CommandError("E_NOT_FOUND", "No project is open. Call create_project first.");
}

export function findCube(ref: string): any {
  const byId = Cube.all.find((c) => c.uuid === ref);
  if (byId) return byId;
  const matches = Cube.all.filter((c) => c.name === ref);
  if (matches.length > 1)
    throw new CommandError("E_INVALID_PARAM", "Ambiguous cube name. Use its UUID: " + ref);
  return matches[0];
}

export function requireCube(ref: string): any {
  const cube = findCube(ref);
  if (!cube) throw new CommandError("E_NOT_FOUND", `Cube not found: ${ref}`);
  return cube;
}

/* ------------------------------------------------------------------ snapshot */

function parentUuid(parent: any): string | null {
  if (!parent || parent === "root") return null;
  return typeof parent === "string" ? parent : (parent.uuid ?? null);
}

export function resolveRefs<T extends { uuid: string; name: string }>(nodes: T[], refs?: string[]) {
  if (!refs) return undefined;
  const byId = new Map(nodes.map((n) => [n.uuid, n]));
  const byName = new Map<string, T | null>();
  for (const n of nodes) byName.set(n.name, byName.has(n.name) ? null : n);
  return [
    ...new Set(
      refs.map((key) => {
        const hit = byId.get(key) ?? byName.get(key);
        if (hit === null) throw new CommandError("E_INVALID_PARAM", "Ambiguous name. Supply a UUID: " + key);
        if (!hit) throw new CommandError("E_NOT_FOUND", "Unknown element: " + key);
        return hit.uuid;
      }),
    ),
  ];
}
export function snapshotElements(): ElementSnapshot[] {
  const out: ElementSnapshot[] = [];
  for (const group of Group?.all ?? []) {
    out.push({
      uuid: group.uuid,
      name: group.name,
      type: "group",
      parent: parentUuid(group.parent),
      origin: [...(group.origin ?? [0, 0, 0])] as Vec3,
      rotation: [...(group.rotation ?? [0, 0, 0])] as Vec3,
      visibility: group.visibility !== false,
    });
  }
  for (const cube of Cube?.all ?? []) {
    out.push({
      uuid: cube.uuid,
      name: cube.name,
      type: "cube",
      parent: parentUuid(cube.parent),
      origin: [...(cube.origin ?? cube.from ?? [0, 0, 0])] as Vec3,
      rotation: [...(cube.rotation ?? [0, 0, 0])] as Vec3,
      from: [...(cube.from ?? [0, 0, 0])] as Vec3,
      to: [...(cube.to ?? [0, 0, 0])] as Vec3,
      inflate: cube.inflate ?? 0,
      visibility: cube.visibility !== false,
      stretch: cube.stretch ? ([...cube.stretch] as Vec3) : undefined,
      meshScale: cube.rescale && Format.rotate_cubes ? (cube.mesh?.scale?.toArray() as Vec3) : undefined,
    });
  }
  return out;
}

export function resolveUvMode(explicit?: UvMode | "auto" | null): UvMode {
  return resolveUvModeFromHints({
    explicit,
    projectBoxUv: typeof Project?.box_uv === "boolean" ? Project.box_uv : null,
    formatBoxUv: typeof Format?.box_uv === "boolean" ? Format.box_uv : null,
    formatId: currentFormatId(),
    cubeBoxFlags: (Cube?.all ?? []).map((c: any) => Boolean(c.box_uv)),
  });
}

/* --------------------------------------------------------------------- reads */

export function getElements(opts: { refs?: string[]; offset?: number; limit?: number }, tab: any = Project) {
  const wanted = opts.refs?.length ? new Set(opts.refs) : null;
  const match = (el: any) => !wanted || wanted.has(el.uuid) || wanted.has(el.name);
  const { groups, cubes } = tabData(tab);
  const rows = [...groups.filter(match), ...cubes.filter(match)];
  const start = opts.offset ?? 0,
    end = start + (opts.limit ?? rows.length);
  const page = new Set(rows.slice(start, end));
  return {
    project_id: tab.uuid,
    total: rows.length,
    next_offset: end < rows.length ? end : null,
    groups: groups
      .filter((g: any) => page.has(g))
      .map((group: any) => ({
        uuid: group.uuid,
        name: group.name,
        parent: parentUuid(group.parent),
        origin: [...(group.origin ?? [])],
        rotation: [...(group.rotation ?? [])],
        visibility: group.visibility !== false,
        export: group.export !== false,
        color: group.color,
        children: (group.children ?? []).map((c: any) => c.uuid),
      })),
    cubes: cubes
      .filter((c: any) => page.has(c))
      .map((cube: any) => ({
        uuid: cube.uuid,
        name: cube.name,
        parent: parentUuid(cube.parent),
        from: [...(cube.from ?? [])],
        to: [...(cube.to ?? [])],
        origin: [...(cube.origin ?? [])],
        rotation: [...(cube.rotation ?? [])],
        inflate: cube.inflate ?? 0,
        visibility: cube.visibility !== false,
        box_uv: cube.box_uv ?? false,
        uv_offset: cube.uv_offset ? [...cube.uv_offset] : null,
        stretch: cube.stretch ? [...cube.stretch] : undefined,
        autouv: cube.autouv,
        shade: cube.shade,
        rescale: cube.rescale,
        export: cube.export !== false,
        color: cube.color,
        mirror_uv: cube.mirror_uv ?? false,
        faces: Object.fromEntries(
          Object.entries(cube.faces ?? {}).map(([name, face]: [string, any]) => [
            name,
            {
              uv: face?.uv ? [...face.uv] : null,
              rotation: face?.rotation ?? 0,
              material_name: face?.material_name,
              cullface: face?.cullface,
              tint: face?.tint,
              enabled: face?.enabled,
              texture: face?.texture?.uuid ?? face?.texture ?? null,
            },
          ]),
        ),
      })),
  };
}

function tabData(tab: any) {
  if (!tab) throw new CommandError("E_NOT_FOUND", "No project is open.");
  const groups = tab === Project ? Group.all : tab.groups;
  const cubes =
    tab === Project ? Cube.all : tab.elements.filter((el: any) => el instanceof Cube || el.type === "cube");
  return { groups, cubes };
}

export function projectSummary(tab: any = Project, includeTree = true) {
  const { groups, cubes } = tabData(tab);
  const outliner = [
    ...groups.map((g: any) => ({
      uuid: g.uuid,
      name: g.name,
      type: "group" as const,
      parent: parentUuid(g.parent),
    })),
    ...cubes.map((c: any) => ({
      uuid: c.uuid,
      name: c.name,
      type: "cube" as const,
      parent: parentUuid(c.parent),
    })),
  ];
  return {
    project_id: tab.uuid,
    active: tab === Project,
    format: tab.format?.id ?? currentFormatId() ?? "unknown",
    name: tab?.name ?? null,
    geometry_name: tab?.geometry_name ?? null,
    texture_width: tab?.texture_width ?? null,
    texture_height: tab?.texture_height ?? null,
    uv_mode: tab === Project ? resolveUvMode() : tab.box_uv ? "box" : "face",
    cubes: cubes.length,
    groups: groups.length,
    textures: (tab.textures ?? Texture.all).length,
    animations: (tab.animations ?? Animation.all).length,
    outliner: includeTree ? outliner : undefined,
  };
}

export { refreshCanvas, withUndo, findTexture };
