export {
  PROTOCOL_VERSION,
  PROTOCOL_VERSION_MCP,
  DEFAULTS,
  ERROR_CODES,
  errorPayloadSchema,
  makeError,
  PROJECT_FORMATS,
  VIEW_PRESETS,
  vec3Schema,
  CAPABILITY_IDS,
  capabilitiesSchema,
  parseSemverParts,
  MIN_BLOCKBENCH_VERSION,
  isBlockbenchSupported,
} from "./protocol.js";
export type { ErrorCode, ErrorPayload, ProjectFormat, ViewPreset, CapabilityId } from "./protocol.js";

export { operation, paintOpSchema } from "./contracts.js";
export type { Operation, PaintOp } from "./contracts.js";

export { TOOL_SPECS, TOOL_NAMES, TOOL_GROUPS, listToolsPayload, zodToJsonSchemaSafe } from "./catalogue.js";
export type { ToolSpec } from "./catalogue.js";

/* pure helpers (unit-testable without Blockbench) */
export * from "./pure/vec.js";
export * from "./pure/color.js";
export * from "./pure/uv.js";
export * from "./pure/audit.js";

export const PROTOCOL_NAME = "luzzi-blockbench-mcp";
export * from "./pure/density.js";
export * from "./pure/inspect.js";
