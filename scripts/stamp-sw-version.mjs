#!/usr/bin/env node
/**
 * Post-build: stamp the service worker cache VERSION with this build's ID
 * (runs automatically via `postbuild`). A new VERSION per deploy makes the
 * browser install the new SW, which then deletes the previous deploy's caches
 * (old hashed chunks would otherwise accumulate forever). Idempotent.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const SW = "out/sw.js";
const BUILD_ID = ".next/BUILD_ID";
const PATTERN = /const VERSION = "nv-[^"]*";/;

if (!existsSync(SW)) {
  console.error("stamp-sw-version: out/sw.js not found (did the build run?)");
  process.exit(1);
}
const buildId = existsSync(BUILD_ID)
  ? readFileSync(BUILD_ID, "utf8").trim()
  : Date.now().toString(36);
const source = readFileSync(SW, "utf8");
if (!PATTERN.test(source)) {
  console.error("stamp-sw-version: VERSION constant not found in out/sw.js");
  process.exit(1);
}
const version = `nv-${buildId.replace(/[^A-Za-z0-9_-]/g, "")}`;
writeFileSync(SW, source.replace(PATTERN, `const VERSION = "${version}";`));
console.warn(`stamp-sw-version: ${version}`);
