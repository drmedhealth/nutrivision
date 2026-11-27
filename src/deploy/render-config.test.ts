// @vitest-environment node
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { OFF_ORIGIN } from "@/lib/food/open-food-facts";
import { PRODUCTION_URL } from "@/lib/site";

const yaml = readFileSync(join(resolve(__dirname, "../.."), "render.yaml"), "utf8");
const lines = yaml.split(/\r?\n/).map((l) => l.trim());

describe("render.yaml", () => {
  it("points NEXT_PUBLIC_SITE_URL at the production domain", () => {
    const keyLine = lines.indexOf("- key: NEXT_PUBLIC_SITE_URL");
    expect(keyLine).toBeGreaterThan(-1);
    expect(lines[keyLine + 1]).toBe(`value: ${PRODUCTION_URL}`);
    expect(yaml).not.toContain("onrender.com");
  });

  it("allows Open Food Facts in the CSP connect-src", () => {
    const directive = lines.find((l) => l.startsWith("connect-src 'self'")) ?? "";
    expect(directive.replace(/;$/, "").split(/\s+/)).toContain(OFF_ORIGIN);
  });
});
