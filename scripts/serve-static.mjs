#!/usr/bin/env node
/**
 * Minimal static server for previewing the `out/` export locally and for
 * Playwright. Mirrors static-host behaviour: /path/ → /path/index.html,
 * 404.html fallback. Not intended for production use.
 *
 *   npm run build && npm run preview   (PORT=4173 by default)
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const ROOT = resolve("out");
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".woff2": "font/woff2",
};

if (!existsSync(ROOT)) {
  console.error("No out/ directory. Run `npm run build` first.");
  process.exit(1);
}

function resolvePath(urlPath) {
  const safe = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, "");
  let file = join(ROOT, safe);
  if (!file.startsWith(ROOT)) return null;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
  return existsSync(file) ? file : null;
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (
    !url.pathname.endsWith("/") &&
    !extname(url.pathname) &&
    existsSync(join(ROOT, url.pathname, "index.html"))
  ) {
    res.writeHead(308, { Location: `${url.pathname}/${url.search}` }).end();
    return;
  }
  const file = resolvePath(url.pathname);
  const target = file ?? join(ROOT, "404.html");
  const type = url.pathname.endsWith("/opengraph-image")
    ? "image/png"
    : (TYPES[extname(target)] ?? "application/octet-stream");
  res.writeHead(file ? 200 : 404, { "Content-Type": type });
  createReadStream(target).pipe(res);
}).listen(PORT, () => console.warn(`Serving out/ on http://localhost:${PORT}`));
