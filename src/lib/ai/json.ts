import type { z } from "zod";
import { AIError, friendlyMessage } from "./errors";
import type { ProviderId } from "./types";

/**
 * Best-effort extraction of a JSON object from model text: strips code fences
 * and prose, then returns the first balanced {...} or [...] block.
 */
export function extractJsonBlock(text: string): string {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = (fenced?.[1] ?? text).trim();
  const start = candidate.search(/[[{]/);
  if (start === -1) return candidate;

  const open = candidate[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return candidate.slice(start, i + 1);
    }
  }
  // Unbalanced (likely truncated): return the tail and let repair try.
  return candidate.slice(start);
}

/**
 * Light-touch repairs for common LLM JSON mistakes: trailing commas, smart
 * quotes, JS comments, NaN/undefined, and unclosed brackets from truncation.
 */
export function repairJson(raw: string): string {
  let s = raw
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\/\/[^\n"]*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\bNaN\b|\bundefined\b/g, "null")
    .replace(/,\s*([}\]])/g, "$1");

  // Close any brackets left open (truncated output).
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  for (const ch of s) {
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") stack.push(ch === "{" ? "}" : "]");
    else if (ch === "}" || ch === "]") stack.pop();
  }
  if (inString) s += '"';
  s = s.replace(/,\s*$/, "");
  while (stack.length) s += stack.pop();
  return s;
}

/** Parse model output as JSON (repairing if needed) and validate it with zod. */
export function parseModelJson<T>(provider: ProviderId, text: string, schema: z.ZodType<T>): T {
  const block = extractJsonBlock(text);
  let value: unknown;
  try {
    value = JSON.parse(block);
  } catch {
    try {
      value = JSON.parse(repairJson(block));
    } catch (err) {
      throw new AIError(
        "invalid_response",
        provider,
        friendlyMessage("invalid_response", provider, "not valid JSON"),
        { cause: err },
      );
    }
  }
  return validate(provider, value, schema);
}

export function validate<T>(provider: ProviderId, value: unknown, schema: z.ZodType<T>): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const first = result.error.issues[0];
    const where = first ? `${first.path.join(".") || "root"}: ${first.message}` : "schema mismatch";
    throw new AIError(
      "invalid_response",
      provider,
      friendlyMessage("invalid_response", provider, where),
      { cause: result.error },
    );
  }
  return result.data;
}
