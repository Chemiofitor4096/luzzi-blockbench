import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeTexelDensity, inspectModel } from "../packages/shared/dist/index.js";

const read = (path) => readFileSync(new URL("../examples/elderbloom/" + path, import.meta.url));
const versions = ["", "-II", "-III", "-IV"];
const models = versions.map((suffix) => JSON.parse(read("models/Elderbloom" + suffix + ".bbmodel")));
assert.deepEqual(models[1].elements, models[2].elements);
assert.deepEqual(models[1].outliner, models[2].outliner);
assert.notEqual(models[1].textures[0].source, models[2].textures[0].source);

for (const [index, model] of models.entries()) {
  assert.equal(model.meta.model_format, "free");
  assert.equal(model.elements.length, [31, 73, 73, 75][index]);
  assert.equal(model.textures.length, 1);
  const [texture] = model.textures;
  const png = read("textures/" + texture.name);
  assert.equal(texture.source, "data:image/png;base64," + png.toString("base64"));
  const sheets = [
    {
      id: "0",
      width: png.readUInt32BE(16),
      height: png.readUInt32BE(20),
      uvWidth: model.resolution.width,
      uvHeight: model.resolution.height,
      frames: 1,
      frame: 0,
    },
  ];
  assert.equal(sheets[0].width, 256);
  assert.equal(sheets[0].height, 256);
  const nodes = [];
  const cubes = new Map(model.elements.map((c) => [c.uuid, c]));
  function visit(items, parent = null) {
    for (const item of items) {
      if (typeof item === "string") {
        const cube = cubes.get(item);
        assert.ok(cube, item);
        cubes.delete(item);
        const faces = {};
        for (const [side, face] of Object.entries(cube.faces)) {
          assert.equal(face.texture, 0);
          faces[side] = { ...face, texture: "0" };
        }
        nodes.push({ ...cube, parent, faces });
      } else {
        nodes.push({ ...item, parent, type: "group", rotation: item.rotation ?? [0, 0, 0] });
        visit(item.children, item.uuid);
      }
    }
  }
  visit(model.outliner);
  assert.equal(cubes.size, 0);
  const check = inspectModel(nodes, sheets, { profile: "generic" });
  const density = analyzeTexelDensity(nodes, sheets, { sample: false, include_hidden: true, expected: 2 });
  const conflicts = check.counts.COPLANAR ?? 0;
  console.log(
    model.name,
    model.elements.length,
    "cubes,",
    conflicts,
    "coplanar,",
    density.dominant_density,
    "texels/unit,",
    density.summary.issues,
    "issues",
  );
  assert.equal(check.summary.errors, 0);
  assert.equal(conflicts, index ? 0 : 9);
  assert.equal(density.dominant_density, 2);
  assert.equal(density.summary.issues, 0);
  assert.equal(density.summary.faces, model.elements.length * 6);
  const preview = read("previews/preview" + versions[index] + ".png");
  assert.equal(preview.toString("ascii", 1, 4), "PNG");
}
