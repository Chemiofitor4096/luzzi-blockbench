/** 工具分发:参数校验 → 处理器 → 统一响应信封 */
import { TOOL_SPECS } from "@bbmcp/shared";
import { CommandError, toErrorPayload } from "./errors.js";
import { statusTools } from "./tools/status.js";
import { projectTools } from "./tools/project.js";
import { geometryTools } from "./tools/geometry.js";
import { uvTools } from "./tools/uv.js";
import { paintTools } from "./tools/paint.js";
import { qualityTools } from "./tools/quality.js";
import { viewTools } from "./tools/views.js";
import { referenceTools } from "./tools/reference.js";

export type ToolHandler = (args: any) => unknown | Promise<unknown>;

export const handlers: Record<string, ToolHandler> = {
  ...statusTools,
  ...projectTools,
  ...geometryTools,
  ...paintTools,
  ...uvTools,
  ...qualityTools,
  ...viewTools,
  ...referenceTools,
};

// Only unwrap whole arguments. JSON-like names, pixel rows and model strings are data.
export function coerceArguments(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export type ToolEnvelope = {
  ok: boolean;
  summary: string;
  result?: unknown;
  error?: ReturnType<typeof toErrorPayload>;
};

/** 校验并执行一个工具,永远返回信封(不抛) */
let queue: Promise<void> = Promise.resolve();
export function runTool(name: string, rawArgs: unknown): Promise<ToolEnvelope> {
  const task = queue.then(() => execute(name, rawArgs));
  queue = task.then(
    () => {},
    () => {},
  );
  return task;
}

async function execute(name: string, rawArgs: unknown): Promise<ToolEnvelope> {
  const spec = Object.hasOwn(TOOL_SPECS, name) && TOOL_SPECS[name];
  if (!spec) {
    const error = toErrorPayload(
      new CommandError(
        "E_UNSUPPORTED_COMMAND",
        `Unknown tool: ${name}. Call tools/list for the supported set.`,
      ),
    );
    return { ok: false, summary: error.message, error };
  }
  const handler = handlers[name];
  if (!handler) {
    const error = toErrorPayload(
      new CommandError("E_UNSUPPORTED_COMMAND", `Tool "${name}" has no implementation.`),
    );
    return { ok: false, summary: error.message, error };
  }
  const coerced = coerceArguments(rawArgs ?? {});
  const parsed = spec.params.safeParse(coerced);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    const error = toErrorPayload(
      new CommandError("E_INVALID_PARAM", `Invalid parameters for ${name} — ${issues}`, parsed.error.flatten()),
    );
    return { ok: false, summary: error.message, error };
  }
  try {
    const { project_id } = parsed.data;
    if (
      project_id &&
      !["switch_project", "get_project_summary", "get_elements"].includes(name) &&
      project_id !== Project?.uuid
    )
      throw new CommandError(
        "E_INVALID_PARAM",
        "Active project changed. Compare project_id against list_projects.",
        { expected: project_id, active: Project?.uuid ?? null },
      );
    const result = await handler(parsed.data);
    return { ok: true, summary: `OK: ${name}`, result: result ?? null };
  } catch (err) {
    const error = toErrorPayload(err);
    return { ok: false, summary: error.message, error };
  }
}

export function registeredToolNames(): string[] {
  return Object.keys(TOOL_SPECS).filter((name) => Boolean(handlers[name]));
}
