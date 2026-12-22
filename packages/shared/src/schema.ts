import { z } from "zod";

type Json = Record<string, unknown>;

/** Deliberately small Zod 3 subset. Unsupported contracts fail at development time.
 * The MCP client expects one schema (never a tuple array) in "items". */
export function zodToJsonSchemaSafe(input: z.ZodTypeAny): Json {
  const convert = zodToJsonSchemaSafe;
  const s = input as z.ZodFirstPartySchemaTypes;
  const d = s._def;
  let result: Json;
  switch (d.typeName) {
    case "ZodObject": {
      const properties: Record<string, Json> = {};
      const required: string[] = [];
      for (const [key, field] of Object.entries(d.shape() as z.ZodRawShape)) {
        properties[key] = convert(field);
        if (!field.isOptional()) required.push(key);
      }
      result = { type: "object", properties, additionalProperties: d.unknownKeys !== "strict" };
      if (required.length) result.required = required;
      break;
    }
    case "ZodTuple": {
      const items = d.items.map(convert);
      if (!items.length || d.rest || items.some((v: Json) => JSON.stringify(v) !== JSON.stringify(items[0])))
        throw new Error("Only homogeneous fixed-length MCP tuples are supported.");
      result = { type: "array", items: items[0], minItems: items.length, maxItems: items.length };
      break;
    }
    case "ZodArray":
      result = { type: "array", items: convert(d.type) };
      if (d.minLength) result.minItems = d.minLength.value;
      if (d.maxLength) result.maxItems = d.maxLength.value;
      if (d.exactLength) result.minItems = result.maxItems = d.exactLength.value;
      break;
    case "ZodString":
      result = { type: "string" };
      for (const c of d.checks) {
        if (c.kind === "min") result.minLength = c.value;
        if (c.kind === "max") result.maxLength = c.value;
      }
      break;
    case "ZodNumber":
      result = { type: "number" };
      for (const c of d.checks) {
        if (c.kind === "int") result.type = "integer";
        if (c.kind === "min") result[c.inclusive ? "minimum" : "exclusiveMinimum"] = c.value;
        if (c.kind === "max") result[c.inclusive ? "maximum" : "exclusiveMaximum"] = c.value;
      }
      break;
    case "ZodBoolean":
      result = { type: "boolean" };
      break;
    case "ZodNull":
      result = { type: "null" };
      break;
    case "ZodLiteral":
      result = { type: typeof d.value, enum: [d.value] };
      break;
    case "ZodEnum":
      result = { type: "string", enum: d.values };
      break;
    case "ZodRecord":
      result = { type: "object", additionalProperties: convert(d.valueType) };
      break;
    case "ZodDiscriminatedUnion":
    case "ZodUnion":
      result = { anyOf: d.options.map(convert) };
      break;
    case "ZodOptional":
      result = convert(d.innerType);
      break;
    case "ZodNullable":
      result = { anyOf: [convert(d.innerType), { type: "null" }] };
      break;
    case "ZodUnknown":
      result = {};
      break;
    default:
      throw new Error("Unsupported Zod contract: " + d.typeName);
  }
  if (input.description) result.description = input.description;
  return result;
}
