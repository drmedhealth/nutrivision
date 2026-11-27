import { beforeEach, describe, expect, it } from "vitest";
import {
  SECRETS_STORAGE_KEY,
  __resetKeystoreCache,
  clearAllSecrets,
  decryptString,
  encryptString,
  hasSecret,
  loadSecret,
  saveSecret,
} from "./keystore";

describe("keystore (AES-GCM, device key in IndexedDB)", () => {
  beforeEach(async () => {
    await clearAllSecrets();
    __resetKeystoreCache();
  });

  it("round-trips a secret and never stores plaintext", async () => {
    await saveSecret("anthropic", "sk-ant-secret-123");
    const raw = localStorage.getItem(SECRETS_STORAGE_KEY) ?? "";
    expect(raw).not.toContain("sk-ant-secret-123");
    expect(hasSecret("anthropic")).toBe(true);
    expect(await loadSecret("anthropic")).toBe("sk-ant-secret-123");
  });

  it("uses a fresh IV for every encryption", async () => {
    const a = await encryptString("same");
    const b = await encryptString("same");
    expect(a.iv).not.toBe(b.iv);
    expect(a.ct).not.toBe(b.ct);
    expect(await decryptString(a)).toBe("same");
  });

  it("reuses the persisted device key across sessions", async () => {
    await saveSecret("openai", "sk-1");
    __resetKeystoreCache(); // simulate a page reload
    expect(await loadSecret("openai")).toBe("sk-1");
  });

  it("removes a secret when saved empty", async () => {
    await saveSecret("gemini", "AIza-1");
    await saveSecret("gemini", "   ");
    expect(hasSecret("gemini")).toBe(false);
    expect(await loadSecret("gemini")).toBeNull();
  });

  it("detects tampering (GCM authentication) and returns null", async () => {
    await saveSecret("openrouter", "sk-or-1");
    const blob = JSON.parse(localStorage.getItem(SECRETS_STORAGE_KEY) ?? "{}") as Record<
      string,
      { iv: string; ct: string }
    >;
    const rec = blob.openrouter;
    if (!rec) throw new Error("missing record");
    rec.ct = rec.ct.slice(0, -4) + (rec.ct.endsWith("AAAA") ? "BBBB" : "AAAA");
    localStorage.setItem(SECRETS_STORAGE_KEY, JSON.stringify(blob));
    expect(await loadSecret("openrouter")).toBeNull();
  });

  it("clearAllSecrets rotates the device key so old ciphertext is unreadable", async () => {
    await saveSecret("anthropic", "sk-old");
    const stolen = localStorage.getItem(SECRETS_STORAGE_KEY);
    await clearAllSecrets();
    expect(hasSecret("anthropic")).toBe(false);
    localStorage.setItem(SECRETS_STORAGE_KEY, stolen ?? "{}");
    expect(await loadSecret("anthropic")).toBeNull();
  });
});
