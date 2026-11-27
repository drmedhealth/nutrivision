import { z } from "zod";

export type JsonSchema = { [key: string]: unknown };

function isRecord(v: unknown): v is JsonSchema {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Convert a zod schema into a "strict" JSON Schema accepted by OpenAI's
 * `json_schema` strict mode (every property required, no additional
 * properties) and also understood by Gemini, OpenRouter and Ollama.
 */
export function toStrictJsonSchema(schema: z.ZodType): JsonSchema {
  const raw = z.toJSONSchema(schema, { target: "draft-7", io: "output" }) as JsonSchema;
  delete raw.$schema;
  return strictify(raw);
}

function strictify(node: unknown): JsonSchema {
  if (!isRecord(node)) return {};
  const out: JsonSchema = { ...node };
  if (out.type === "object" && isRecord(out.properties)) {
    const props: JsonSchema = {};
    for (const [k, v] of Object.entries(out.properties)) props[k] = strictify(v);
    out.properties = props;
    out.required = Object.keys(props);
    out.additionalProperties = false;
  }
  if (out.items !== undefined) out.items = strictify(out.items);
  for (const key of ["anyOf", "oneOf", "allOf"] as const) {
    const list = out[key];
    if (Array.isArray(list)) out[key] = list.map(strictify);
  }
  return out;
}
