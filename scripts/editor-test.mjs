/**
 * Optional local integration tests for the actual Blockbench renderer.
 * Serve only bundled editor assets to a clean, disposable Chromium context.
 * This never opens an existing tab, reads a user profile or touches MCP tokens.
 */
import { createRequire } from "node:module";
import { openSync, readSync, readFileSync, closeSync, writeFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const archive =
  process.env.BLOCKBENCH_ASAR ||
  path.join(process.env.LOCALAPPDATA, "Programs", "Blockbench", "resources", "app.asar");
const web = process.env.BLOCKBENCH_WEB;
if (!web)
  throw new Error(
    "Set BLOCKBENCH_WEB to a directory containing the official web bundle (web.js and web.html).",
  );
const fd = openSync(archive, "r");
const read = (length, start) => {
  const bytes = Buffer.alloc(length);
  assert.equal(readSync(fd, bytes, 0, length, start), length);
  return bytes;
};
const header = read(16, 0);
const files = JSON.parse(read(header.readUInt32LE(12), 16));
function asset(name) {
  if (name === "dist/bundle.js" || name === "index.html")
    return readFileSync(path.join(web, name.endsWith(".js") ? "web.js" : "web.html"));
  const f = name.split("/").reduce((dir, key) => dir?.files?.[key], files);
  if (f?.offset != null && typeof f.size === "number")
    return read(f.size, 8 + header.readUInt32LE(4) + Number(f.offset));
}
const mime = {
  js: "text/javascript",
  css: "text/css",
  html: "text/html",
  png: "image/png",
  svg: "image/svg+xml",
  json: "application/json",
  woff2: "font/woff2",
  woff: "font/woff",
};
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--enable-webgl"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1240, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    // Do not load remote plugins, send telemetry, or fetch news.
    if (url.origin !== "http://localhost") {
      if (
        [
          "/content/news.json",
          "/gh/JannisX11/blockbench-plugins/plugins.json",
          "/api/stats/plugins",
          "/api/event/new_installation",
        ].includes(url.pathname)
      )
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          headers: { "Access-Control-Allow-Origin": "*" },
          body: "{}",
        });
      return route.abort();
    }
    const key = decodeURIComponent(url.pathname.slice(1)) || "index.html";
    const body = asset(key);
    if (!body) {
      if (route.request().resourceType() === "xhr") console.log("missing xhr", key);
      return route.fulfill({ status: 404, body: "" });
    }
    return route.fulfill({ contentType: mime[key.split(".").pop()] ?? "application/octet-stream", body });
  });
  await page.goto("http://localhost/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.Blockbench?.setup_successful, null, { timeout: 15000 });
  await page.addScriptTag({ path: "packages/plugin/dist/testing.browser.js" });
  await page.evaluate(() => LuzziTest.registerMetaUndo());
  console.log(
    "Editor",
    await page.evaluate(() => [
      Blockbench.version,
      LuzziTest.registeredToolNames().length,
      typeof ModelProject,
      typeof setupProject,
      typeof Screencam,
    ]),
  );
  const run = async (name, args = {}) => {
    const reply = await page.evaluate(([n, a]) => LuzziTest.runTool(n, a), [name, args]);
    assert.equal(reply.ok, true, name + " " + JSON.stringify(reply.error));
    return reply.result;
  };
  const first = await run("create_project", {
    format: "java_block",
    name: "Luzzi isolated test",
    texture_width: 16,
    texture_height: 16,
  });
  console.log("Project", first);
  const tex = await run("ensure_texture", { name: "test.png", width: 32, height: 32, fill: "#b47728" });
  await run("edit_texture", {
    texture: tex.uuid,
    edits: [{ ops: [{ type: "rect", x: 0, y: 0, width: 4, height: 8, color: "#564633" }] }],
  });
  const edit = await run("apply_operations", {
    operations: [
      { op: "create_group", name: "frame", id: "f", origin: [8, 8, 8] },
      {
        op: "create_cube",
        name: "panel",
        parent: "f",
        id: "p",
        from: [4, 4, 5],
        to: [12, 12, 5],
        origin: [8, 8, 5],
        texture: null,
        faces: {
          north: { texture: tex.uuid, uv: [0, 0, 8, 8], rotation: 90 },
          south: { texture: tex.uuid, uv: [8, 0, 0, 8] },
        },
      },
      {
        op: "create_cube",
        name: "outline",
        parent: "f",
        from: [12.25, 12.25, 8],
        to: [3.75, 3.75, 6],
        texture: tex.uuid,
      },
    ],
  });
  assert.equal(edit.created.length, 3);
  const data = await run("get_elements");
  assert.equal(data.cubes.length, 2);
  assert.deepEqual(data.cubes[0].faces.north.uv, [0, 0, 8, 8]);
  assert.equal(data.cubes[0].faces.east.texture, null);
  assert.deepEqual(data.cubes[1].from, [12.25, 12.25, 8]);
  console.log("Analysis", (await run("analyze_texel_density")).summary, (await run("check_model")).counts);
  assert.equal((await run("analyze_texel_density")).dominant_density, 2);
  await run("undo");
  assert.equal((await run("get_project_summary")).cubes, 0);
  assert.equal((await run("get_project_summary")).groups, 0);
  await run("redo");
  assert.equal((await run("get_project_summary")).cubes, 2);
  assert.equal((await run("get_project_summary")).groups, 1);
  console.log("Native group & cube undo/redo OK");
  const tree = () =>
    page.evaluate(() => ({
      root: Outliner.root.map((n) => n.uuid),
      elements: Project.elements.map((n) => n.uuid),
      groups: Group.all.map((g) => [g.uuid, ...g.children.map((c) => c.uuid)]),
      nodes: Object.keys(Project.nodes_3d).sort(),
    }));
  const expectedTree = await tree();
  const saved = await run("get_elements");
  await run("set_project_meta", { name: "Renamed", texture_width: 32, texture_height: 32 });
  assert.equal((await run("get_project_summary")).name, "Renamed");
  assert.equal((await run("analyze_texel_density")).dominant_density, 2);
  await run("undo");
  assert.equal((await run("get_project_summary")).name, "Luzzi isolated test");
  assert.equal((await run("get_project_summary")).texture_width, 16);
  assert.deepEqual((await run("get_elements")).cubes, saved.cubes);
  await run("redo");
  assert.equal((await run("get_project_summary")).name, "Renamed");
  await run("undo");
  assert.deepEqual(await tree(), expectedTree);
  const failed = await page.evaluate(async () => {
    const undoIndex = Undo.index;
    const original = Cube.prototype.addTo;
    try {
      Cube.prototype.addTo = function (...args) {
        const r = original.apply(this, args);
        if (this.name === "trigger") throw Error("forced editor failure");
        return r;
      };
      const r = await LuzziTest.runTool("apply_operations", {
        operations: [
          { op: "update", ref: "panel", name: "changed" },
          { op: "create_group", name: "undo test", id: "test_group" },
          { op: "create_cube", parent: "test_group", name: "trigger", from: [0, 0, 0], to: [1, 1, 1] },
        ],
      });
      return [r.ok, r.error?.message, Undo.index === undoIndex, !!Undo.current_save];
    } finally {
      Cube.prototype.addTo = original;
    }
  });
  assert.deepEqual(failed, [false, "forced editor failure", true, false]);
  assert.deepEqual(await run("get_elements"), saved);
  assert.deepEqual(await tree(), expectedTree);
  // Read Blockbench's actual vertex UVs, independently of the plugin's mapping.
  const nativeCorner = await page.evaluate(() => {
    const cube = Cube.all.find((c) => c.name === "panel");
    const start = Canvas.face_order.indexOf("north") * 8;
    const uv = cube.mesh.geometry.attributes.uv.array.slice(start, start + 6);
    const image = cube.faces.north.getTexture();
    const u = uv[0] + (uv[2] - uv[0] + uv[4] - uv[0]) / 32;
    const v = uv[1] + (uv[3] - uv[1] + uv[5] - uv[1]) / 32;
    return [Math.floor(u * image.width), Math.floor((1 - v) * image.height)];
  });
  assert.deepEqual(nativeCorner, [0, 15]);
  await run("edit_texture", {
    edits: [
      {
        face: { cube: "panel", face: "north" },
        ops: [{ type: "pixels", pixels: [{ x: 0, y: 0, color: "#37a7ec" }] }],
      },
    ],
  });
  const corner = await run("get_texture", { rect: [...nativeCorner, 1, 1], output: "pixels" });
  assert.equal(corner.rows[0][0], "#37a7ecff");
  await run("undo");
  const beforeResize = await run("get_texture", { output: "revision" });
  await run("resize_texture", { width: 64, height: 64, rescale_uvs: true });
  assert.equal((await run("get_texture", { output: "revision" })).width, 64);
  await run("undo");
  assert.deepEqual(await run("get_texture", { output: "revision" }), beforeResize);
  assert.deepEqual((await run("get_elements")).cubes, saved.cubes);
  console.log("Native face UV orientation and bitmap resize undo OK");
  const layout = await run("get_uv_layout", { texture: tex.uuid, image: true });
  assert.match(layout.map.data_url, /^data:image/);
  await run("edit_uv", {
    action: "pack",
    cubes: ["panel"],
    texture: tex.uuid,
    preserve_others: false,
    mode: "face",
    padding: 0,
  });
  assert.equal((await run("get_elements")).cubes[0].faces.east.texture, null);
  await run("undo");
  assert.deepEqual((await run("get_elements")).cubes, saved.cubes);
  console.log("Project metadata, UV packing undo and injected host failure rollback OK");
  const project = await run("get_model_json", { codec: "project" });
  const java = await run("get_model_json", { codec: "java_block", bitmaps: true });
  assert.match(java.bitmaps.test, /^data:image\/png;base64,/);
  assert.match(project.model.textures[0].source, /^data:image\/png;base64,/);
  assert.deepEqual(await tree(), expectedTree);
  assert.equal(java.model.elements.length, 2);
  const second = await run("apply_model_json", { codec: "project", model: project.model, name: "Copy" });
  assert.notEqual(second.project_id, first.project_id);
  assert.equal((await run("get_project_summary")).cubes, 2);
  assert.equal((await run("get_elements", { project_id: first.project_id })).cubes.length, 2);
  assert.equal((await run("list_projects")).active_id, second.project_id);
  await run("switch_project", { project_id: first.project_id });
  assert.equal((await run("get_project_summary")).name, "Luzzi isolated test");
  console.log("Tab switch and codec roundtrip OK");
  const stable = await run("get_elements");
  await run("duplicate_elements", { refs: ["frame"], mirror: "x", pivot: [8, 8, 8], offset: [0, 1, 0] });
  assert.equal((await run("get_project_summary")).cubes, 4);
  await run("undo");
  assert.deepEqual((await run("get_elements")).cubes, stable.cubes);
  await run("transform_elements", { refs: ["frame"], translate: [1, 2, 3], rotate: [0, 0, 45] });
  await run("undo");
  assert.deepEqual((await run("get_elements")).cubes, stable.cubes);
  await run("apply_operations", { operations: [{ op: "delete", ref: "frame" }] });
  assert.equal((await run("get_project_summary")).cubes, 0);
  await run("undo");
  assert.equal((await run("get_project_summary")).groups, 1);
  assert.equal((await run("get_project_summary")).cubes, 2);
  const oldPixel = await run("get_texture", { output: "revision" });
  await run("edit_texture", { edits: [{ ops: [{ type: "fill", color: "#aa3355" }] }] });
  assert.notEqual((await run("get_texture", { output: "revision" })).revision, oldPixel.revision);
  await run("undo");
  assert.equal((await run("get_texture", { output: "revision" })).revision, oldPixel.revision);
  console.log("Mirror, transform, subtree delete and pixel undo OK");
  await run("apply_model_json", { mode: "merge", codec: "project", model: project.model });
  assert.equal((await run("get_project_summary")).cubes, 4);
  await run("undo");
  assert.equal((await run("get_project_summary")).cubes, 2);
  const j = await run("apply_model_json", {
    codec: "java_block",
    model: java.model,
    bitmaps: java.bitmaps,
    name: "Imported JSON",
  });
  assert.equal((await run("get_project_summary")).cubes, 2);
  assert.deepEqual(j.notes, []);
  assert.equal((await run("analyze_texel_density")).dominant_density, 2);
  assert.deepEqual((await run("get_model_json", { codec: "java_block" })).model.textures, java.model.textures);
  const javaBefore = await run("get_elements");
  await run("apply_model_json", {
    mode: "merge",
    codec: "java_block",
    model: java.model,
    bitmaps: java.bitmaps,
  });
  assert.equal((await run("get_project_summary")).cubes, 4);
  await run("undo");
  assert.deepEqual((await run("get_elements")).cubes, javaBefore.cubes);
  console.log("Native project and Java import/merge/undo OK", j.notes);
  await run("switch_project", { project_id: second.project_id });
  const optional = process.env.LUZZI_TEST_MODEL;
  if (optional) {
    const model = JSON.parse(readFileSync(optional, "utf8"));
    await run("apply_model_json", { codec: "project", model });
    console.log("Fixture", await run("get_project_summary", { outliner: false }));
  }
  await page.waitForFunction(() => Texture.all.every((t) => t.img.complete), null, { timeout: 10000 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const analysis = await run("analyze_texel_density", { detail: "summary" });
  console.log("Texels", analysis.dominant_density, analysis.summary, analysis.distribution.slice(0, 5));
  if (process.env.LUZZI_EXPECT_DENSITY) {
    assert.equal(analysis.dominant_density, Number(process.env.LUZZI_EXPECT_DENSITY));
    assert.equal(analysis.summary.issues, 0);
    assert.equal(analysis.seams.length, 0);
    assert.equal(analysis.seam_scan_truncated, false);
  }
  const issues = await run("analyze_texel_density", { detail: "issues", limit: 500 });
  const flags = {};
  for (const f of issues.faces)
    for (const code of f.flags) {
      const k = f.sample + " / " + code;
      flags[k] = (flags[k] ?? 0) + 1;
    }
  console.log("Issues", flags, issues.seams.length, issues.faces.slice(0, 1));
  const allCubes = (await run("get_elements")).cubes;
  console.log(
    "Seams",
    issues.seams.map((m) => [
      ...["a", "b"].map((k) => [allCubes.find((c) => c.uuid === m[k][0])?.name, m[k][1]]),
      m.offset_texels,
    ]),
  );
  console.log("Findings", (await run("check_model")).counts);
  const before = await page.evaluate(() => [
    Preview.selected.camera.position.toArray(),
    Project.view_mode,
    settings.shading.value,
  ]);
  for (const mode of ["viewport", "orthographic", "solid", "unlit", "wireframe"]) {
    const result = await run("capture_views", {
      mode,
      ...(mode === "viewport" ? {} : { views: mode === "orthographic" ? ["iso", "north"] : ["iso"] }),
      max_edge: 600,
    });
    for (const shot of result.views) {
      const png = Buffer.from(shot.data_url.split(",")[1], "base64");
      console.log(mode, shot.view, shot.width, shot.height, png.length);
      assert.ok(png.length > 300 && shot.width <= 600 && shot.height <= 600);
      if (process.env.LUZZI_TEST_OUTPUT)
        writeFileSync(path.join(process.env.LUZZI_TEST_OUTPUT, mode + "-" + shot.view + ".png"), png);
    }
  }
  assert.deepEqual(
    await page.evaluate(() => [
      Preview.selected.camera.position.toArray(),
      Project.view_mode,
      settings.shading.value,
    ]),
    before,
  );
  if (await page.evaluate(() => !!Format.display_mode)) {
    const checkState = () =>
      page.evaluate(() => [
        Modes.id,
        Preview.selected.id,
        Preview.selected.camera.position.toArray(),
        Project.view_mode,
        settings.shading.value,
        Object.keys(Project.display_settings),
      ]);
    const start = await checkState();
    const shot = await run("capture_views", { slot: "gui" });
    assert.equal(shot.slot, "gui");
    if (process.env.LUZZI_TEST_OUTPUT)
      writeFileSync(
        path.join(process.env.LUZZI_TEST_OUTPUT, "gui.png"),
        Buffer.from(shot.views[0].data_url.split(",")[1], "base64"),
      );
    assert.deepEqual(await checkState(), start);
  }
  const selected = await run("set_camera_angle", { preset: "north" });
  assert.equal(selected.target.length, 3);
  const ref = await run("capture_views", { mode: "viewport", max_edge: 640 });
  const loaded = await run("reference_images", { action: "load", data_url: ref.views[0].data_url });
  const compared = await run("reference_images", { action: "compare", id: loaded.id, view: "north" });
  console.log("Reference overlap", compared.match_percent);
  await run("reference_images", { action: "clear" });
  if (await page.evaluate(() => !!Modes.options.display && Format.display_mode)) {
    await page.evaluate(() => Modes.options.display.select());
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const display = await run("capture_views", { mode: "display" });
    assert.equal(display.views.length, 1);
    console.log("Native display slot", display.views[0].width, display.views[0].height);
    if (process.env.LUZZI_TEST_OUTPUT)
      writeFileSync(
        path.join(process.env.LUZZI_TEST_OUTPUT, "display.png"),
        Buffer.from(display.views[0].data_url.split(",")[1], "base64"),
      );
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
  closeSync(fd);
}
