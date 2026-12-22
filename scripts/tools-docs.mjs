import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { TOOL_GROUPS, TOOL_SPECS, listToolsPayload } from "../packages/shared/dist/index.js";

const groups = {
  project: "工程和文件",
  geometry: "几何",
  analysis: "测量与检查",
  uv: "UV",
  texture: "贴图",
  view: "视口与参考图",
  history: "历史记录",
};
const tools = listToolsPayload();
const lines = [
  "# luzzi-blockbench-mcp 工具表",
  "",
  "共 " +
    tools.length +
    " 个工具。由 `npm run tools:docs` 从运行时契约生成。完整类型、枚举、范围和嵌套结构见 [tools.json](tools.json)。调用例子见 [操作示例](examples.md)。",
  "",
  "“可改动”包括编辑工程、写文件、切换页签或改变会话状态。支持预检的写工具可通过 `dry_run: true` 只验证参数与引用。",
  "",
  "可选的 `project_id` 是当前工程 UUID 保护条件。`get_project_summary` 和 `get_elements` 允许读取非活动页。需要切换时调用 `switch_project`。",
  "",
];
const fields = (keys) => (keys.length ? keys.map((k) => "`" + k + "`").join("、") : "—");
for (const group of TOOL_GROUPS) {
  const entries = tools.filter((t) => TOOL_SPECS[t.name].group === group);
  lines.push(
    "## " + groups[group] + "（" + entries.length + "）",
    "",
    "| 工具 | 访问 | 必填 | 可选 |",
    "|---|---|---|---|",
  );
  for (const { name, inputSchema: s } of entries) {
    const required = s.required ?? [],
      optional = Object.keys(s.properties).filter((k) => !required.includes(k));
    lines.push(
      "| `" +
        name +
        "` | " +
        (TOOL_SPECS[name].mutation ? "可改动" : "读取") +
        " | " +
        fields(required) +
        " | " +
        fields(optional) +
        " |",
    );
  }
  lines.push("");
  for (const { name, description } of entries) lines.push("- `" + name + "` " + description);
  lines.push("");
}

const docs = new URL("../docs/", import.meta.url);
mkdirSync(docs, { recursive: true });
for (const [name, data] of [
  ["tools.md", lines.join("\n")],
  ["tools.json", JSON.stringify({ tools }, null, 2) + "\n"],
]) {
  const file = new URL(name, docs);
  if (process.argv.includes("--check")) {
    if (readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== data)
      throw Error("Outdated " + name + ". Run npm run tools:docs.");
  } else writeFileSync(file, data);
}
console.log("Documented " + tools.length + " tools in " + TOOL_GROUPS.length + " groups.");
