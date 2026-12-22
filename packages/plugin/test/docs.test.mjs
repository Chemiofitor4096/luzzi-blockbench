/** Keep user-facing examples executable and the v1 migration index complete. */
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { installMockBlockbench } from "./mock-blockbench.mjs";
import { runTool, TOOL_SPECS } from "../dist/testing.mjs";

const mock = installMockBlockbench();
const read = (path) => readFileSync(new URL("../../../" + path, import.meta.url), "utf8");
const examples = [...read("docs/examples.md").matchAll(/```json\s+([\s\S]*?)```/g)].map((m) =>
  JSON.parse(m[1]),
);

test("all documented calls validate against their public contract", () => {
  expect(examples.length).toBeGreaterThan(14);
  for (const example of examples) {
    const spec = TOOL_SPECS[example.name];
    expect(spec, example.name).toBeDefined();
    expect(spec.params.parse(example.arguments)).toEqual(example.arguments);
  }
});

test("the documented two-sided example measures two patterned faces without mixed density", async () => {
  mock.reset();
  const results = {};
  for (const example of examples.slice(0, 7)) {
    const reply = await runTool(example.name, example.arguments);
    expect(reply.ok, JSON.stringify(reply.error)).toBe(true);
    results[example.name] = reply.result;
  }
  expect(results.analyze_texel_density).toMatchObject({
    dominant_density: 2,
    summary: {
      faces: 2,
      issues: 0,
      skipped: { disabled: 4 },
      counts: { patterned: 2 },
    },
  });
  expect(results.check_model.counts).toEqual({ PLANE: 1, UV_SHARED: 1 });
  expect(results.capture_views.views.map((s) => s.view)).toEqual(["north", "iso"]);
  for (const example of examples.slice(7, 10)) {
    const reply = await runTool(example.name, example.arguments);
    expect(reply.result?.dry_run, JSON.stringify(reply.error)).toBe(true);
  }
  expect(Cube.all.length).toBe(1);
});

test("each v1 command has a documented migration or retirement", () => {
  const legacy = read("archive/v1/packages/shared/src/catalogue.ts");
  const names = [...legacy.matchAll(/\bspec\(\s*"([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(names).size).toBe(96);
  const guide = read("docs/migration.md");
  for (const name of names) expect(guide.includes("`" + name + "`"), name).toBe(true);
});
