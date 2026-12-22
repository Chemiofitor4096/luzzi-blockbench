/** Package exactly the verified desktop bundle, optional bridge, licenses and installation docs. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PROTOCOL_NAME, TOOL_NAMES } from "../packages/shared/dist/index.js";
const root = fileURLToPath(new URL("../", import.meta.url));
const dest = join(root, "release");
const dist = join(root, "packages", "plugin", "dist");
const readJSON = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const pkg = readJSON("package.json"),
  plugin = readJSON("packages/plugin/package.json");
assert.equal(plugin.name, PROTOCOL_NAME);
assert.equal(pkg.name, plugin.name);
assert.equal(pkg.version, plugin.version);
assert.equal(TOOL_NAMES.length, 35);
assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
mkdirSync(dest, { recursive: true });
const main = "luzzi_blockbench_mcp.js",
  gateway = "gateway.mjs";
const source = readFileSync(join(dist, main), "utf8");
assert.match(source, /Plugin\.register\("luzzi_blockbench_mcp"/);
assert.doesNotMatch(source, /\b(?:execute_script|request_review|get_guide|generate_animation|LuzziTest)\b/);
const files = [main, gateway, "INSTALL.md", "README.md", "LICENSE"];
for (const name of files) {
  const file = join(dest, name);
  const input = name === "LICENSE" ? join(root, name) : name.endsWith(".md") ? file : join(dist, name);
  const bytes = readFileSync(input, "utf8").replaceAll("\r\n", "\n");
  if (!existsSync(file) || readFileSync(file, "utf8") !== bytes) writeFileSync(file, bytes);
}
const sha = (name) =>
  createHash("sha256")
    .update(readFileSync(join(dest, name)))
    .digest("hex") +
  "  " +
  name;
const archive = pkg.name + "-" + pkg.version + ".zip";
const temp = ".luzzi-release-" + process.pid + ".zip";
assert.ok(!existsSync(join(dest, temp)));
const windows = process.platform === "win32";
const command = windows ? "tar.exe" : "zip";
const params = windows ? ["-a", "-cf", temp, ...files] : ["-q", "-X", temp, ...files];
execFileSync(command, params, { cwd: dest, windowsHide: true });
const entries = execFileSync(windows ? "tar.exe" : "unzip", windows ? ["-tf", temp] : ["-Z1", temp], {
  cwd: dest,
  encoding: "utf8",
  windowsHide: true,
})
  .trim()
  .split(/\r?\n/);
assert.deepEqual(entries.sort(), [...files].sort());
renameSync(join(dest, temp), join(dest, archive));
writeFileSync(join(dest, "SHA256SUMS"), [...files, archive].map(sha).join("\n") + "\n");
console.log("Ready:", join(dest, main), join(dest, archive));
