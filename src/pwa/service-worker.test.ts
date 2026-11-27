// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const ROOT = resolve(__dirname, "../..");
const SW_SOURCE = readFileSync(join(ROOT, "public/sw.js"), "utf8");
const ORIGIN = "https://nutrivision.example";

type Listener = (event: unknown) => void;

/** Load public/sw.js into a sandbox with a fake Cache Storage and fetch. */
function loadWorker(fetchImpl: (req: Request) => Promise<Response>) {
  const listeners: Record<string, Listener> = {};
  const store = new Map<string, Response>();
  const cache = {
    put: vi.fn(async (key: string, res: Response) => void store.set(String(key), res)),
    addAll: vi.fn(async () => undefined),
  };
  const caches = {
    open: vi.fn(async () => cache),
    match: vi.fn(async (key: string | Request) =>
      store.get(typeof key === "string" ? key : new URL(key.url).href),
    ),
    keys: vi.fn(async () => [...store.keys()]),
    delete: vi.fn(async () => true),
  };
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: Listener) => (listeners[type] = fn),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
  };
  runInNewContext(SW_SOURCE, {
    self,
    caches,
    fetch: fetchImpl,
    URL,
    Response,
    Promise,
  });

  /** Dispatch a fetch event; returns the response, or null when the SW does not intercept. */
  async function dispatch(request: Request): Promise<Response | null> {
    let responded: Promise<Response> | null = null;
    listeners.fetch?.({ request, respondWith: (p: Promise<Response>) => (responded = p) });
    if (!responded) return null;
    const res = await responded;
    await new Promise((r) => setTimeout(r, 0)); // let async cache writes settle
    return res;
  }
  return { dispatch, store, cache, self, listeners };
}

const basic = (body: string, status = 200) => {
  const res = new Response(body, { status });
  Object.defineProperty(res, "type", { value: "basic" });
  return res;
};

describe("service worker", () => {
  it("waits for the page's SKIP_WAITING message instead of activating on install", async () => {
    const { self, listeners } = loadWorker(async () => basic("ok"));
    let installed: Promise<unknown> = Promise.resolve();
    listeners.install?.({ waitUntil: (p: Promise<unknown>) => (installed = p) });
    await installed;
    expect(self.skipWaiting).not.toHaveBeenCalled();
    listeners.message?.({ data: { type: "SKIP_WAITING" } });
    expect(self.skipWaiting).toHaveBeenCalledTimes(1);
  });

  it("never intercepts Open Food Facts lookups", async () => {
    const { dispatch } = loadWorker(async () => basic("ok"));
    const res = await dispatch(
      new Request("https://world.openfoodfacts.org/api/v2/product/3017620422003.json"),
    );
    expect(res).toBeNull();
  });

  it("never intercepts cross-origin provider calls", async () => {
    const fetchImpl = vi.fn(async () => basic("{}"));
    const { dispatch, cache } = loadWorker(fetchImpl);
    for (const url of [
      "https://api.anthropic.com/v1/models/claude-opus-5-5",
      "https://generativelanguage.googleapis.com/v1beta/models/x",
      "http://localhost:11434/api/tags",
    ]) {
      expect(await dispatch(new Request(url, { headers: { "x-api-key": "sk-ant-secret" } }))).toBe(
        null,
      );
    }
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(cache.put).not.toHaveBeenCalled();
  });

  it("does not cache same-origin requests that carry credentials or target /api/", async () => {
    const { dispatch, cache } = loadWorker(async () => basic("ok"));
    expect(
      await dispatch(new Request(`${ORIGIN}/x`, { headers: { Authorization: "Bearer sk-1" } })),
    ).toBe(null);
    expect(await dispatch(new Request(`${ORIGIN}/v1/models?key=AIzaSecret`))).toBe(null);
    expect(await dispatch(new Request(`${ORIGIN}/api/chat`))).toBe(null);
    expect(await dispatch(new Request(`${ORIGIN}/x`, { method: "POST", body: "{}" }))).toBe(null);
    expect(cache.put).not.toHaveBeenCalled();
  });

  it("caches successful same-origin GETs by path only, and never caches errors", async () => {
    const { dispatch, store } = loadWorker(async (req) =>
      req.url.includes("missing") ? basic("nope", 404) : basic("chunk"),
    );
    await dispatch(new Request(`${ORIGIN}/_next/static/chunks/missing.js`));
    expect(store.size).toBe(0);
    await dispatch(new Request(`${ORIGIN}/analyze/index.txt?_rsc=abc`));
    await dispatch(new Request(`${ORIGIN}/analyze/index.txt?_rsc=def`));
    expect([...store.keys()]).toEqual([`${ORIGIN}/analyze/index.txt`]);
  });

  it("falls back to the app shell only for navigations when offline", async () => {
    const { dispatch, store } = loadWorker(async () => {
      throw new TypeError("offline");
    });
    store.set("/", basic("<html>shell</html>"));
    const nav = new Request(`${ORIGIN}/planner/`);
    Object.defineProperty(nav, "mode", { value: "navigate" });
    expect(await (await dispatch(nav))?.text()).toContain("shell");
    const data = await dispatch(new Request(`${ORIGIN}/planner/index.txt`));
    expect(data?.type).toBe("error");
  });
});

describe("post-build scripts", () => {
  function makeOut() {
    const dir = mkdtempSync(join(tmpdir(), "nv-out-"));
    mkdirSync(join(dir, "out/analyze/__next.analyze"), { recursive: true });
    mkdirSync(join(dir, ".next"), { recursive: true });
    writeFileSync(join(dir, "out/analyze/__next.analyze/__PAGE__.txt"), "page-v1");
    writeFileSync(join(dir, "out/sw.js"), SW_SOURCE);
    writeFileSync(join(dir, ".next/BUILD_ID"), "abc123\n");
    return dir;
  }
  const run = (dir: string, script: string) =>
    execFileSync(process.execPath, [join(ROOT, "scripts", script)], {
      cwd: dir,
      encoding: "utf8",
      stdio: "pipe",
    });

  it("flattens nested prefetch files idempotently and refreshes stale aliases", () => {
    const dir = makeOut();
    const flat = join(dir, "out/analyze/__next.analyze.__PAGE__.txt");
    run(dir, "flatten-segment-prefetch.mjs");
    expect(readFileSync(flat, "utf8")).toBe("page-v1");
    run(dir, "flatten-segment-prefetch.mjs");
    expect(readFileSync(flat, "utf8")).toBe("page-v1");
    writeFileSync(join(dir, "out/analyze/__next.analyze/__PAGE__.txt"), "page-v2");
    run(dir, "flatten-segment-prefetch.mjs");
    expect(readFileSync(flat, "utf8")).toBe("page-v2");
  });

  it("stamps the service worker cache version with the build ID", () => {
    const dir = makeOut();
    run(dir, "stamp-sw-version.mjs");
    run(dir, "stamp-sw-version.mjs");
    const sw = readFileSync(join(dir, "out/sw.js"), "utf8");
    expect(sw).toContain('const VERSION = "nv-abc123";');
    expect(sw.match(/const VERSION =/g)).toHaveLength(1);
  });
});
