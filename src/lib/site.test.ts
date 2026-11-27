import { describe, expect, it } from "vitest";
import { PRODUCTION_URL, resolveSiteUrl } from "./site";

describe("resolveSiteUrl", () => {
  it("defaults to the production domain, never localhost", () => {
    expect(resolveSiteUrl(undefined)).toBe(PRODUCTION_URL);
    expect(resolveSiteUrl("")).toBe("https://getnutrivision.com");
  });

  it("honours an override and strips trailing slashes", () => {
    expect(resolveSiteUrl("https://preview.example.com/")).toBe("https://preview.example.com");
  });
});
