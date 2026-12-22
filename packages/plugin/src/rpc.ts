/** MCP JSON-RPC 层:initialize / tools / resources / prompts,并把图片变成 image 内容块 */
import { PROTOCOL_VERSION_MCP, PROTOCOL_NAME, TOOL_SPECS, listToolsPayload } from "@bbmcp/shared";
import { PLUGIN_VERSION } from "./version.js";
import { runTool } from "./dispatch.js";
import { toErrorPayload } from "./errors.js";
import { logActivity, session } from "./session.js";

type Content = { type: "text"; text: string } | { type: "image"; data: string; mimeType: string };

type JsonRpcId = string | number | null;

function text(value: unknown): string {
  return typeof value === "string" ? value : (JSON.stringify(value) ?? "(undefined)");
}

/** 把 data_url 字段抽出为 MCP image 块,并从 JSON 里去掉冗长的 base64 */
function attachImages(result: unknown): { payload: unknown; images: Content[] } {
  const images: Content[] = [];
  const strip = (value: unknown, key?: string): unknown => {
    if (typeof value === "string") {
      if ((key === "data_url" || key === "composite_data_url") && value.startsWith("data:image/")) {
        const match = /^data:([^;]+);base64,(.+)$/.exec(value);
        if (match) images.push({ type: "image", data: match[2], mimeType: match[1] });
        return `[image:${key ?? "image"}]`;
      }
      return value;
    }
    if (Array.isArray(value)) return value.map((item) => strip(item));
    if (value && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, item] of Object.entries(value)) out[k] = strip(item, k);
      return out;
    }
    return value;
  };
  return { payload: strip(result), images };
}

function resourcesList() {
  return {
    resources: [
      {
        uri: "luzzi-blockbench-mcp://activity",
        name: "activity-log",
        title: "Recent MCP activity",
        description: "Ring buffer of the last tool calls, with timing and failures.",
        mimeType: "application/json",
      },
    ],
  };
}

function readResource(uri: string) {
  if (uri === "luzzi-blockbench-mcp://activity") {
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              activity: session.activity.slice(-100),
              scoped_directory: session.scopedDirectory,
              references: session.references.length,
            },
            null,
            2,
          ),
        },
      ],
    };
  }
  return null;
}

export async function handleMcp(
  message: unknown,
): Promise<{ status: number; body?: string; sessionId?: string }> {
  if (Array.isArray(message)) {
    const responses: unknown[] = [];
    for (const item of message) {
      const single = await handleOne(item);
      if (single.body) responses.push(JSON.parse(single.body));
    }
    return { status: 200, body: JSON.stringify(responses) };
  }
  return handleOne(message);
}

async function handleOne(message: unknown): Promise<{ status: number; body?: string; sessionId?: string }> {
  if (!message || typeof message !== "object") {
    return {
      status: 400,
      body: JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }),
    };
  }
  const msg = message as { jsonrpc?: string; id?: JsonRpcId; method?: string; params?: any };
  const hasId = Object.prototype.hasOwnProperty.call(msg, "id");
  const id = hasId ? (msg.id as JsonRpcId) : null;
  const method = msg.method;

  if (!method) {
    return {
      status: 400,
      body: JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32600, message: "Invalid Request" } }),
    };
  }
  if (!hasId && method.startsWith("notifications/")) return { status: 202 };

  const ok = (result: unknown) => ({ status: 200, body: JSON.stringify({ jsonrpc: "2.0", id, result }) });

  switch (method) {
    case "initialize":
      return {
        status: 200,
        sessionId: `bbmcp-${Date.now().toString(36)}`,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: msg.params?.protocolVersion ?? PROTOCOL_VERSION_MCP,
            capabilities: { tools: {}, resources: {} },
            serverInfo: { name: PROTOCOL_NAME, version: PLUGIN_VERSION },
          },
        }),
      };
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: listToolsPayload() });
    case "tools/call": {
      const name = msg.params?.name ?? "";
      const started = Date.now();
      const envelope = await runTool(name, msg.params?.arguments);
      const { payload, images } =
        name === "get_model_json" ? { payload: envelope.result, images: [] } : attachImages(envelope.result);
      const content: Content[] = [
        {
          type: "text",
          text: text({
            ok: envelope.ok,
            summary: envelope.summary,
            ...(envelope.ok ? { result: payload } : { error: envelope.error }),
          }),
        },
        ...images,
      ];
      logActivity({ at: started, tool: name, ok: envelope.ok, ms: Date.now() - started });
      return ok({ content, isError: !envelope.ok });
    }
    case "resources/list":
      return ok(resourcesList());
    case "resources/read": {
      const resource = readResource(String(msg.params?.uri ?? ""));
      if (!resource)
        return {
          status: 200,
          body: JSON.stringify({
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Unknown resource: ${msg.params?.uri}` },
          }),
        };
      return ok(resource);
    }
    case "prompts/list":
      return ok({ prompts: [] });
    default:
      return {
        status: 200,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        }),
      };
  }
}

export function toolByName(name: string) {
  return TOOL_SPECS[name];
}

export { toErrorPayload };
