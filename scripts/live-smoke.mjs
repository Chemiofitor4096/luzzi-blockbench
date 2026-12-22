/** Read-only protocol and schema check. Never opens or edits a model. */
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { connection } from "./lib/mcp-token.mjs";
import { listToolsPayload, PROTOCOL_NAME, PROTOCOL_VERSION_MCP } from "../packages/shared/dist/index.js";

const version = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
export async function smoke(env) {
  const rpc = connection(env);
  const init = await rpc("initialize", {
    protocolVersion: PROTOCOL_VERSION_MCP,
    capabilities: {},
    clientInfo: { name: "luzzi-readonly-check", version },
  });
  assert.equal(init.serverInfo.name, PROTOCOL_NAME);
  assert.equal(init.serverInfo.version, version);
  await rpc("notifications/initialized", {}, true);
  const { tools } = await rpc("tools/list", {});
  const expected = listToolsPayload();
  assert.deepEqual(
    tools.map((t) => t.name),
    expected.map((t) => t.name),
  );
  for (let i = 0; i < tools.length; i++) assert.deepEqual(tools[i].inputSchema, expected[i].inputSchema);
  const read = async (name) => {
    const r = await rpc("tools/call", { name, arguments: {} });
    const reply = JSON.parse(r.content.find((item) => item.type === "text").text);
    assert.equal(reply.ok, true, name + " failed");
    return reply.result;
  };
  const health = await read("health");
  assert.equal(health.server, PROTOCOL_NAME);
  assert.equal(health.tool_count, tools.length);
  const tabs = await read("list_projects");
  assert.ok(Array.isArray(tabs.projects));
  return {
    server: health.server,
    plugin: health.plugin_version,
    editor: health.blockbench_version,
    tools: tools.length,
    projects: tabs.projects.length,
    capabilities: health.capabilities,
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(await smoke(process.env));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
