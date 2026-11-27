import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AIError } from "./errors";
import { extractJsonBlock, parseModelJson, repairJson } from "./json";
import { toStrictJsonSchema } from "./json-schema";

const Schema = z.object({ name: z.string(), n: z.number(), tags: z.array(z.string()) });

describe("LLM JSON extraction & repair", () => {
  it("extracts JSON from code fences and prose", () => {
    expect(extractJsonBlock('Sure!\n```json\n{"a":1}\n```\nHope that helps')).toBe('{"a":1}');
    expect(extractJsonBlock('Result: {"a":{"b":"}"}} trailing')).toBe('{"a":{"b":"}"}}');
  });

  it("repairs trailing commas, smart quotes and truncation", () => {
    expect(JSON.parse(repairJson('{"a":1,"b":[1,2,],}'))).toEqual({ a: 1, b: [1, 2] });
    expect(JSON.parse(repairJson("{\u201Ca\u201D: 1}"))).toEqual({ a: 1 });
    expect(JSON.parse(repairJson('{"a":[1,2,{"b":"x'))).toEqual({ a: [1, 2, { b: "x" }] });
    expect(JSON.parse(repairJson('{"a": NaN}'))).toEqual({ a: null });
  });

  it("parses and validates with zod", () => {
    expect(
      parseModelJson("openai", '```json\n{"name":"x","n":2,"tags":["a",],}\n```', Schema),
    ).toEqual({ name: "x", n: 2, tags: ["a"] });
  });

  it("throws a typed invalid_response error on schema mismatch", () => {
    try {
      parseModelJson("gemini", '{"name":"x","n":"two","tags":[]}', Schema);
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(AIError);
      expect((err as AIError).code).toBe("invalid_response");
      expect((err as AIError).message).toMatch(/n:/);
    }
  });

  it("throws on unparseable text", () => {
    expect(() => parseModelJson("ollama", "I cannot see any food", Schema)).toThrow(AIError);
  });
});

describe("toStrictJsonSchema", () => {
  it("marks every property required and forbids extras (OpenAI strict mode)", () => {
    const schema = toStrictJsonSchema(
      z.object({
        a: z.string(),
        nested: z.object({ b: z.number().nullable() }),
        list: z.array(z.object({ c: z.boolean() })),
      }),
    );
    expect(schema.$schema).toBeUndefined();
    expect(schema.required).toEqual(["a", "nested", "list"]);
    expect(schema.additionalProperties).toBe(false);
    const props = schema.properties as Record<string, Record<string, unknown>>;
    expect(props.nested?.additionalProperties).toBe(false);
    expect((props.list?.items as Record<string, unknown>).required).toEqual(["c"]);
  });
});
