/** Check the real, local npm tarball without a registry or running install scripts. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../packages/plugin/", import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "luzzi-pack-"));
const npm = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd,
    encoding: "utf8",
    windowsHide: true,
  });
try {
  const [pack] = JSON.parse(npm("pack", "--ignore-scripts", "--json", "--pack-destination", temp));
  const name = "luzzi-blockbench-mcp";
  const plugin = "dist/luzzi_blockbench_mcp.js";
  const bin = "bin/" + name + ".mjs";
  const root = JSON.parse(readFileSync(join(cwd, "../../package.json"), "utf8"));
  assert.equal(pack.name, name);
  assert.equal(pack.version, root.version);
  assert.deepEqual(
    pack.files.map((f) => f.path).sort(),
    ["LICENSE", "README.md", "package.json", bin, plugin, "dist/gateway.mjs"].sort(),
  );
  npm(
    "install",
    "--prefix",
    temp,
    "--offline",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    "--no-package-lock",
    "--workspaces=false",
    join(temp, pack.filename),
  );
  const dir = join(temp, "node_modules", name);
  const cli = (flag) =>
    execFileSync(process.execPath, [join(dir, bin), flag], {
      cwd: temp,
      encoding: "utf8",
      windowsHide: true,
      env: { ...process.env, BBMCP_URL: "", BBMCP_TOKEN: "" },
    }).trim();
  assert.equal(cli("--plugin-path"), join(dir, plugin));
  assert.equal(cli("--http-url"), "http://127.0.0.1:39742/mcp");
  assert.match(cli("--help"), /--plugin-path/);
  for (const f of [plugin, "dist/gateway.mjs"]) {
    assert.deepEqual(readFileSync(join(dir, f)), readFileSync(join(cwd, f)));
  }
  console.log("Verified offline install and CLI:", pack.filename, pack.size, "bytes");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
