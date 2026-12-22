import { test, beforeEach, afterEach, expect, vi } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installMockBlockbench } from "./mock-blockbench.mjs";
import {
  handlers,
  runTool,
  listToolsPayload,
  registeredToolNames,
  session,
  handleMcp,
} from "../dist/testing.mjs";

const mock = installMockBlockbench();
const panel = {
  op: "create_cube",
  id: "p",
  name: "panel",
  from: [1, 1, 1],
  to: [4, 3, 1],
  texture: null,
  faces: { north: { uv: [0, 0, 3, 2], texture: false }, south: { uv: [3, 0, 0, 2], texture: false } },
};
const frame = { op: "create_group", id: "f", name: "frame", origin: [2, 2, 2] };
const create = (operations, extra = {}) => call("apply_operations", { operations, ...extra });
async function call(name, args = {}) {
  const r = await runTool(name, args);
  expect(r.ok, name + " " + JSON.stringify(r.error)).toBe(true);
  return r.result;
}
const open = () =>
  call("create_project", { format: "java_block", name: "test", texture_width: 16, texture_height: 16 });
const atlas = async (size = 16) =>
  call("ensure_texture", { name: "atlas", width: size, height: size, fill: "#4488cc" });
const edit = (ops, target = {}, options = {}) =>
  call("edit_texture", { edits: [{ ...target, ops }], ...options });
const pixels = async (args) => (await call("get_texture", { output: "pixels", ...args })).rows;
let dir;
beforeEach(async () => {
  mock.reset();
  session.scopedDirectory = null;
  delete Undo.current_save;
  await open();
});
afterEach(() => {
  vi.restoreAllMocks();
  session.scopedDirectory = null;
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  }
});

test("advertised, registered and dispatched tools have exact parity", () => {
  const declared = listToolsPayload().map((t) => t.name);
  expect(new Set(declared).size).toBe(35);
  expect(registeredToolNames()).toEqual(declared);
  expect(Object.keys(handlers).sort()).toEqual(declared.sort());
  for (const name of [
    "execute_script",
    "get_guide",
    "audit_complexity",
    "request_review",
    "generate_array",
    "run_action",
  ])
    expect(declared).not.toContain(name);
});

test("all nested schemas use a single object items type and vectors carry bounds", () => {
  let tuples = 0;
  function visit(item) {
    if (!item || typeof item !== "object") return;
    if (item.type === "array") {
      expect(Array.isArray(item.items)).toBe(false);
      expect(item.items).toBeTypeOf("object");
      if (item.minItems === item.maxItems && item.maxItems) {
        tuples++;
        expect([2, 3, 4]).toContain(item.minItems);
        expect(item.items.type).toBe("number");
      }
    }
    for (const v of Object.values(item)) visit(v);
  }
  visit(listToolsPayload());
  expect(tuples).toBeGreaterThan(20);
});

test("disabled faces retain explicit null, vectors are finite and tuples are strict", async () => {
  for (const from of [
    [1, 2],
    [1, 2, 3, 4],
    [Infinity, 0, 1],
  ]) {
    expect((await runTool("apply_operations", { operations: [{ ...panel, from }] })).ok).toBe(false);
  }
  expect((await runTool("apply_operations", { operations: [{ ...panel, unknown: true }] })).ok).toBe(false);
  const r = await call("apply_operations", JSON.stringify({ operations: [{ ...panel, name: "[1,2]" }] }));
  expect(r.created[0].name).toBe("[1,2]");
  const { cubes } = await call("get_elements");
  expect(cubes[0].faces.east.texture).toBeNull();
  expect(cubes[0].faces.north.texture).toBe(false);
});

test.each(["get_guide", "execute_script", "install_plugin", "constructor", "missing"])(
  "unregistered %s is not callable",
  async (name) => {
    expect((await runTool(name, {})).error.code).toBe("E_UNSUPPORTED_COMMAND");
  },
);

test("batch is prevalidated before editing and plans hierarchy changes", async () => {
  const start = mock.state.undoInit;
  const operations = [frame, { ...panel, parent: "f" }, { op: "update", ref: "p", to: [-2, 3, 1] }];
  const plan = await create(operations, { dry_run: true });
  expect(plan.created).toHaveLength(2);
  for (const bad of [
    { op: "create_group", parent: "p", name: "bad" },
    { ...panel, id: "duplicate", parent: "absent" },
    { op: "update", ref: "f", parent: "f" },
    { op: "set_face", ref: "p", face: "north", texture: "unknown" },
    { op: "update", ref: "f", from: [1, 2, 3] },
    { op: "create_group", name: "root" },
    frame,
  ]) {
    expect((await runTool("apply_operations", { operations: [...operations, bad] })).ok).toBe(false);
  }
  expect(Cube.all).toHaveLength(0);
  expect(mock.state.undoInit).toBe(start);
  const done = await create(operations);
  expect(mock.state.undoInit).toBe(start + 1);
  expect(done.created[1].uuid).toBe(Cube.all[0].uuid);
  expect(Cube.all[0].parent).toBe(Group.all[0]);
  expect(Cube.all[0].to[0]).toBe(-2);
});

test("native undo holds actual grouped objects, including deletions and rollback", async () => {
  const finish = vi.spyOn(Undo, "finishEdit");
  const init = vi.spyOn(Undo, "initEdit");
  await create([frame, { ...panel, parent: "f" }]);
  expect(finish.mock.calls.at(-1)[1].groups[0]).toBe(Group.all[0]);
  expect(finish.mock.calls.at(-1)[1].elements[0]).toBe(Cube.all[0]);
  const del = await create([{ op: "delete", ref: "frame" }]);
  expect(del.deleted).toHaveLength(2);
  expect(finish.mock.calls.at(-1)[1].elements).toHaveLength(0);
  const cancel = vi.spyOn(Undo, "cancelEdit");
  vi.spyOn(Cube.prototype, "init").mockImplementationOnce(() => {
    throw new Error("editor rejected element");
  });
  expect((await runTool("apply_operations", { operations: [frame, panel] })).ok).toBe(false);
  expect(cancel).toHaveBeenCalledWith(true);
  expect(init.mock.calls.at(-1)[0].groups[0]).toBe(Group.all[0]);
});

test("editor refusing undo prevents mutations", async () => {
  vi.spyOn(Undo, "initEdit").mockImplementationOnce(() => {
    throw new Error("busy");
  });
  expect((await runTool("apply_operations", { operations: [panel] })).ok).toBe(false);
  expect(Cube.all).toHaveLength(0);
});

test("per-face properties, repeated names, signed coordinates, and updates are preserved", async () => {
  const tex = await atlas();
  const r = await create([
    panel,
    { ...panel, id: "q", from: [5, 5, 5], to: [2, 2, 2], stretch: [1, 2, 1] },
    {
      op: "set_face",
      ref: "q",
      face: "north",
      texture: "atlas",
      rotation: 90,
      tint: 3,
      cullface: "west",
      uv: [1, 6, 0, 2],
    },
  ]);
  expect((await runTool("apply_operations", { operations: [{ op: "delete", ref: "panel" }] })).ok).toBe(false);
  const page = await call("get_elements", { offset: 1, limit: 1 });
  expect(page.cubes[0].uuid).toBe(r.created[1].uuid);
  expect(page.cubes[0].faces.north).toMatchObject({
    texture: tex.uuid,
    rotation: 90,
    tint: 3,
    cullface: "west",
    uv: [1, 6, 0, 2],
  });
  expect(page.cubes[0].stretch).toEqual([1, 2, 1]);
  expect(page.cubes[0].to).toEqual([2, 2, 2]);
  const checks = await call("check_model");
  expect(checks.counts.INVERTED).toBe(1);
  expect((await call("check_model", { rules: { INVERTED: "off" } })).counts.INVERTED).toBeUndefined();
  expect((await runTool("check_model", { rules: { NO_SUCH_RULE: "info" } })).ok).toBe(false);
});

test("duplicate preserves hierarchy and rotated UVs, transform handles selected subtrees once", async () => {
  await create([frame, { ...panel, parent: "f" }, { op: "set_face", ref: "p", face: "north", rotation: 90 }]);
  const copy = await call("duplicate_elements", { refs: ["frame", "panel"], count: 2, offset: [2, 0, 0] });
  expect(copy.created).toHaveLength(4);
  expect(Cube.all[2].from).toEqual([5, 1, 1]);
  expect(Cube.all[1].parent).toBe(Group.all[1]);
  expect(Cube.all[1].faces.north.rotation).toBe(90);
  await call("transform_elements", { refs: ["frame", "panel"], translate: [0, 2, 0] });
  expect(Cube.all[0].from).toEqual([1, 3, 1]);
  await call("transform_elements", { refs: ["frame"], rotate: [0, 0, 45] });
  expect((await runTool("transform_elements", { refs: ["frame"], scale: [1, 2, 1] })).ok).toBe(false);
  expect((await call("measure_model", { refs: ["frame"] })).cubes).toBe(1);
});

test("mirror swaps opposite faces while keeping negative dimensions", async () => {
  await create([
    {
      ...panel,
      from: [4, 1, 1],
      to: [1, 3, 1],
      faces: { east: { uv: [1, 2, 3, 4], texture: false, cullface: "east" } },
    },
  ]);
  await call("transform_elements", { refs: ["panel"], mirror: "x", pivot: [2, 0, 0] });
  const c = Cube.all[0];
  expect(c.from[0]).toBe(3);
  expect(c.to[0]).toBe(0);
  expect(c.faces.west).toMatchObject({ uv: [3, 2, 1, 4], texture: false, cullface: "west" });
});

test("tab UUID read is passive, wrong-tab write fails, selection is explicit", async () => {
  const id = Project.uuid;
  await create([panel]);
  const second = await open();
  expect((await call("list_projects")).projects).toHaveLength(2);
  expect((await call("get_project_summary", { project_id: id })).cubes).toBe(1);
  expect((await call("get_elements", { project_id: id })).cubes).toHaveLength(1);
  expect(Project.uuid).toBe(second.project_id);
  expect((await runTool("apply_operations", { project_id: id, operations: [panel] })).ok).toBe(false);
  expect(Cube.all).toHaveLength(0);
  await call("switch_project", { project_id: id });
  expect(Project.uuid).toBe(id);
  expect(Cube.all).toHaveLength(1);
});

test("project JSON survives RPC image extraction and no path is needed", async () => {
  const model = {
    meta: { model_format: "java_block", format_version: "5.0" },
    elements: [],
    textures: [{ source: "data:image/png;base64,AQID" }],
  };
  vi.spyOn(Codecs.project, "compile").mockImplementation(() => model);
  const rpc = await handleMcp({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "get_model_json" },
  });
  const content = JSON.parse(rpc.body).result.content;
  expect(content).toHaveLength(1);
  expect(JSON.parse(content[0].text).result.model).toEqual(model);
});

test("JSON imports do not implicitly re-open linked external files or overwrite active tabs", async () => {
  const first = Project.uuid;
  const model = {
    meta: { model_format: "java_block", format_version: "5.0" },
    resolution: { width: 16, height: 16 },
    elements: [],
    textures: [{ path: "private.png", source: "data:image/png;base64,AA==" }],
    editor_state: { save_path: "private.bbmodel" },
  };
  Codecs.project.parse = vi.fn();
  Codecs.project.merge = vi.fn();
  const preflight = await call("apply_model_json", { codec: "project", model, dry_run: true });
  expect(preflight.dry_run).toBe(true);
  expect(Codecs.project.parse).not.toHaveBeenCalled();
  expect(Project.uuid).toBe(first);
  const result = await call("apply_model_json", { codec: "project", model });
  expect(result.project_id).not.toBe(first);
  const imported = Codecs.project.parse.mock.calls[0][0];
  expect(imported.editor_state).toBeUndefined();
  expect(imported.textures[0].path).toBeUndefined();
  expect(model.textures[0].path).toBe("private.png");
  await call("apply_model_json", { codec: "project", model, mode: "merge" });
  expect(Project.uuid).toBe(result.project_id);
  expect(Codecs.project.merge).toHaveBeenCalledOnce();
  Codecs.project.parse.mockImplementation(() => {
    throw new Error("bad import");
  });
  expect((await runTool("apply_model_json", { codec: "project", model })).ok).toBe(false);
  expect(Project.uuid).toBe(result.project_id);
  expect(ModelProject.all).toHaveLength(2);
});

test("file I/O is scoped, honors overwrite and awaits async codecs", async () => {
  dir = mkdtempSync(join(tmpdir(), "luzzi-model-"));
  const path = join(dir, "demo.gltf");
  expect((await runTool("export_model", { codec: "gltf", path })).ok).toBe(false);
  mock.state.autoAnswerDialogs = true;
  await call("project_scope", { action: "request", path: dir });
  await call("export_model", { path, codec: "gltf" });
  expect(JSON.parse(readFileSync(path, "utf8")).asset.version).toBe("2.0");
  expect((await runTool("export_model", { codec: "gltf", path })).ok).toBe(false);
  expect((await runTool("export_model", { codec: "wrong", path })).ok).toBe(false);
  expect((await runTool("save_project", { path: join(dir, "..", "out.bbmodel") })).ok).toBe(false);
  const file = join(dir, "test.bbmodel");
  writeFileSync(
    file,
    JSON.stringify({ meta: { model_format: "java_block", format_version: "5.0" }, elements: [] }),
  );
  Codecs.project.parse = vi.fn();
  await call("open_project", { path: file });
  expect(Codecs.project.parse).toHaveBeenCalledOnce();
  await call("project_scope", { action: "revoke" });
  expect((await runTool("open_project", { path: file })).ok).toBe(false);
});

test("native capture uses the selected viewport without forced aspect ratio", async () => {
  const spy = vi.spyOn(Screencam, "screenshotPreview");
  const r = await call("capture_views");
  expect(spy.mock.calls[0][0]).toBe(Preview.selected);
  expect(spy.mock.calls[0][1]).toEqual({ crop: false });
  expect(r.views[0].view).toBe("viewport");
  await call("capture_views", { views: ["iso", "west"] });
  expect(spy.mock.calls[1][0]).toBe(Screencam.NoAAPreview);
  expect(spy).toHaveBeenCalledTimes(3);
});

test("temporary render overrides are restored even if native rendering throws", async () => {
  vi.spyOn(Screencam, "screenshotPreview").mockImplementationOnce(() => {
    expect(settings.shading.value).toBe(false);
    throw new Error("renderer failed");
  });
  expect((await runTool("capture_views", { mode: "unlit" })).ok).toBe(false);
  expect(settings.shading.value).toBe(true);
  expect(Project.view_mode).toBe("textured");
  expect(BarItems.view_mode.value).toBe("textured");
  expect((await runTool("capture_views", { mode: "display" })).ok).toBe(false);
});

test("ordered edits are staged, revision protected and committed as one native edit", async () => {
  await atlas();
  const rev = (await call("get_texture", { output: "revision" })).revision;
  const count = mock.state.undoFinish;
  const r = await edit(
    [
      { type: "fill", color: null },
      { type: "rect", x: 1, y: 1, width: 3, height: 3, color: "#b06c42" },
      { type: "line", x: 1, y: 1, x2: 3, y2: 3, color: "#ffffff" },
      { type: "flood", x: 0, y: 0, color: "#23263b" },
      { type: "replace", from: "#b06c42", to: "#932000" },
    ],
    {},
    { expected_revision: rev },
  );
  expect(mock.state.undoFinish).toBe(count + 1);
  expect(r.revision).not.toBe(rev);
  const rows = await pixels({ rect: [0, 0, 4, 4] });
  expect(rows[0][0]).toBe("#23263bff");
  expect(rows[1][1]).toBe("#ffffffff");
  expect(rows[1][2]).toBe("#932000ff");
  expect(
    (
      await runTool("edit_texture", {
        edits: [{ ops: [{ type: "fill", color: null }] }],
        expected_revision: rev,
      })
    ).ok,
  ).toBe(false);
  expect(
    (
      await runTool("edit_texture", {
        edits: [
          {
            ops: [
              { type: "fill", color: null },
              { type: "rect", x: 99, y: 0, width: 1, height: 1, color: "#abc" },
            ],
          },
        ],
      })
    ).ok,
  ).toBe(false);
  expect((await call("get_texture", { output: "revision" })).revision).toBe(r.revision);
});

test("face pixel editing uses actual bitmap scale and the native rotation convention", async () => {
  const t = await atlas(32);
  const target = { face: { cube: "panel", face: "north" } };
  await create([{ ...panel, faces: { north: { uv: [0, 0, 1, 2], rotation: 90, texture: t.uuid } } }]);
  await edit([{ type: "grid", rows: ["RBBB", "BBBB"], palette: { R: "#f00", B: "#00f" } }], target);
  const rows = await pixels({ rect: [0, 0, 2, 4] });
  expect(rows[3][0]).toBe("#ff0000ff");
  expect(rows[0][1]).toBe("#0000ffff");
  expect((await pixels(target))[0][0]).toBe("#ff0000ff");
  const density = await call("analyze_texel_density");
  expect(density.faces[0].pixel_span).toEqual([4, 2]);
  expect(density.faces[0].sample).toBe("patterned");
  expect(density.faces[0].flags).toContain("anisotropic");
  expect((await call("analyze_texture", target)).unique_colors).toBe(2);
});

test("copy is stable across overlapping atlas regions, pixels and transforms", async () => {
  const t = await atlas();
  await create([
    {
      ...panel,
      faces: { north: { uv: [0, 0, 2, 2], texture: t.uuid }, south: { uv: [1, 0, 3, 2], texture: t.uuid } },
    },
  ]);
  await edit([
    {
      type: "pixels",
      pixels: [
        { x: 0, y: 0, color: "#f00" },
        { x: 1, y: 0, color: "#0f0" },
      ],
    },
  ]);
  await edit([{ type: "copy", source: { cube: "panel", face: "north" } }], {
    face: { cube: "panel", face: "south" },
  });
  expect((await pixels({ rect: [0, 0, 3, 1] }))[0]).toEqual(["#ff0000ff", "#ff0000ff", "#00ff00ff"]);
  await edit([{ type: "transform", operation: "rotate_90" }], { rect: [1, 0, 2, 2] });
  expect((await pixels({ rect: [1, 0, 2, 2] }))[1][1]).toBe("#00ff00ff");
});

test("resize and project canvas scaling do not silently change one another", async () => {
  await atlas();
  await create([panel]);
  await call("resize_texture", { width: 32, height: 32 });
  expect(Project.texture_width).toBe(16);
  await call("set_project_meta", { texture_width: 32, texture_height: 32 });
  expect(Cube.all[0].faces.north.uv).toEqual([0, 0, 6, 4]);
  expect(Texture.all[0].width).toBe(32);
  expect((await call("get_texture", { output: "pixels" })).rows[0][0]).toBe("#4488ccff");
});

test("texture creation is idempotent and atlas modifications preserve other animation frames", async () => {
  const t = await atlas();
  expect((await atlas()).uuid).toBe(t.uuid);
  Texture.all[0].frameCount = 2;
  await edit([{ type: "fill", color: "#12aabb" }], {}, { frame: 1 });
  expect((await pixels({ frame: 1 }))[0][0]).toBe("#12aabbff");
  expect((await pixels({ frame: 0 }))[0][0]).toBe("#4488ccff");
});

test("UV transforms, auto mapping, packing and scoped PNG export are reachable", async () => {
  mock.state.autoAnswerDialogs = true;
  dir = mkdtempSync(join(tmpdir(), "luzzi-texture-"));
  await call("project_scope", { action: "request", path: dir });
  const t = await atlas();
  await create([panel]);
  await call("assign_texture", { texture: t.uuid, cubes: ["panel"] });
  await call("edit_uv", { action: "auto", cubes: ["panel"], mode: "face" });
  await call("edit_uv", { action: "pack", cubes: ["panel"], padding: 0 });
  await call("edit_uv", { action: "transform", faces: [{ cube: "panel", face: "north" }], translate: [1, 1] });
  expect((await call("get_uv_layout", { image: true })).map.data_url).toMatch(/^data:image/);
  const path = join(dir, "texture.png");
  await call("texture_png", { action: "export", texture: t.uuid, path });
  expect(readFileSync(path).length).toBeGreaterThan(0);
});

test("undo and redo route to the active project history", async () => {
  const undo = vi.spyOn(Undo, "undo"),
    redo = vi.spyOn(Undo, "redo");
  await call("undo");
  await call("redo");
  expect(undo).toHaveBeenCalledOnce();
  expect(redo).toHaveBeenCalledOnce();
});

test("UV layout and packing isolate other textures, disabled faces and rotated dimensions", async () => {
  const a = await atlas(),
    b = await call("ensure_texture", { name: "trim", width: 32, height: 32 });
  await create([
    {
      ...panel,
      faces: {
        north: { texture: a.uuid, uv: [2, 4, 4, 7], rotation: 90 },
        south: { texture: b.uuid, uv: [2, 4, 4, 7] },
        up: { texture: null, uv: [5, 8, 6, 10] },
      },
    },
  ]);
  const before = (await call("get_elements")).cubes[0].faces;
  expect(await call("get_uv_layout", { limit: 1 })).toMatchObject({
    summary: { islands: 2, shared_regions: 0, partial_pairs: 0 },
    next_offset: 1,
    unit: "uv",
  });
  expect((await runTool("get_uv_layout", { image: true })).ok).toBe(false);
  const only = await call("get_uv_layout", { texture: "atlas", image: true });
  expect(only.map.texture).toBe(a.uuid);
  expect(only.islands).toHaveLength(1);
  expect(only.islands[0].uv_size).toEqual([2, 3]);
  expect((await runTool("edit_uv", { action: "pack" })).ok).toBe(false);
  expect((await runTool("edit_uv", { action: "auto", texture: "atlas" })).ok).toBe(false);
  await call("edit_uv", { action: "pack", texture: "atlas", mode: "face" });
  const after = (await call("get_elements")).cubes[0].faces;
  expect(after.north).toMatchObject({ uv: [0, 0, 2, 3], rotation: 90, texture: a.uuid });
  expect(after.south).toEqual(before.south);
  expect(after.up).toEqual(before.up);
});

test("a UV quarter-turn preserves density and rotates the sampled corners", async () => {
  const t = await atlas();
  await create([{ ...panel, faces: { north: { uv: [0, 0, 3, 2], texture: t.uuid } } }]);
  const target = { face: { cube: "panel", face: "north" } };
  await call("edit_uv", {
    action: "transform",
    faces: [target.face],
    pivot: [0, 0],
    rotate: "90",
    translate: [2, 0],
  });
  const face = (await call("get_elements")).cubes[0].faces.north;
  expect(face).toMatchObject({ uv: [0, 0, 2, 3], rotation: 270 });
  await edit([{ type: "pixels", pixels: [{ x: 0, y: 0, color: "#abc" }] }], target);
  expect((await pixels({ rect: [1, 0, 1, 1] }))[0][0]).toBe("#aabbccff");
  expect((await call("analyze_texel_density")).faces[0].density).toEqual([1, 1]);
});

test("UV expansion preserves pixels and cannot silently resize other textures", async () => {
  const t = await atlas();
  await create([{ ...panel, to: [20, 3, 1], faces: { north: { texture: t.uuid, uv: [0, 0, 1, 1] } } }]);
  expect((await runTool("edit_uv", { action: "pack" })).ok).toBe(false);
  const r = await call("edit_uv", { action: "pack", auto_resize: true });
  expect(r.uv_size).toEqual([32, 16]);
  expect((await pixels({ rect: [0, 0, 1, 1] }))[0][0]).toBe("#4488ccff");
  expect((await pixels({ rect: [31, 0, 1, 1] }))[0][0]).toBe("#00000000");
  await call("ensure_texture", { name: "second" });
  await create([{ op: "update", ref: "panel", to: [40, 3, 1] }]);
  expect((await runTool("edit_uv", { action: "pack", texture: t.uuid, auto_resize: true })).ok).toBe(false);
  expect(Project.texture_width).toBe(32);
});

test("ambiguous references and implicit multi-atlas edits never select an arbitrary target", async () => {
  const t = await atlas();
  await call("ensure_texture", { name: "other" });
  await create([panel, { ...panel, id: "p2" }]);
  for (const name of ["analyze_texel_density", "measure_model", "transform_elements"]) {
    expect((await runTool(name, { refs: ["panel"] })).error.code).toBe("E_INVALID_PARAM");
    expect((await runTool(name, { refs: ["unknown"] })).error.code).toBe("E_NOT_FOUND");
  }
  expect((await runTool("edit_texture", { edits: [{ ops: [{ type: "fill", color: "#ddd" }] }] })).ok).toBe(
    false,
  );
  expect((await pixels({ texture: t.uuid, rect: [0, 0, 1, 1] }))[0][0]).toBe("#4488ccff");
});
