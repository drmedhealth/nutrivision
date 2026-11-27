import { describe, expect, it } from "vitest";
import { errorFromResponse, redactSecrets } from "./errors";

describe("redactSecrets", () => {
  it("masks provider API keys and bearer tokens", () => {
    const text =
      "Incorrect API key provided: sk-proj-abcdefghijklmnop1234. Also sk-ant-api03-ZZZZZZZZZZZZ, AIzaSyA1234567890abcdefghijk, Bearer sk-or-v1-1234567890abcd, url?key=AIzaXYZ&alt=sse";
    const out = redactSecrets(text);
    expect(out).not.toMatch(/abcdefghijklmnop1234|ZZZZZZZZZZZZ|1234567890abcdefghijk|AIzaXYZ/);
    expect(out).toContain("sk-proj-[redacted]");
    expect(out).toContain("AIza[redacted]");
  });

  it("leaves ordinary text alone", () => {
    expect(redactSecrets("model not found: gpt-5.5")).toBe("model not found: gpt-5.5");
  });
});

describe("errorFromResponse", () => {
  it("never surfaces a key echoed in the provider's error body", async () => {
    const res = new Response(
      JSON.stringify({ error: { message: "Bad value for key sk-ant-api03-secretsecretsecret" } }),
      { status: 400 },
    );
    const err = await errorFromResponse("anthropic", res);
    expect(err.message).not.toContain("secretsecretsecret");
  });
});
