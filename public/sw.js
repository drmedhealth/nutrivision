/* NutriVision service worker: offline app shell for the static export.
 *
 * Privacy rules (do not relax):
 *  - Only same-origin GET requests are ever handled or cached. Calls to AI
 *    providers are cross-origin and pass straight through, untouched.
 *  - Requests that carry credentials (Authorization / API-key headers, key=
 *    query params) or target an /api/ path are never cached, even if a user
 *    points a provider at a same-origin proxy.
 *
 * VERSION is stamped with the build ID by scripts/stamp-sw-version.mjs at
 * postbuild, so every deploy installs a fresh SW and prunes old caches.
 *
 * Updates: a new SW waits until the page asks it to take over (the app shows
 * an "Update available — Reload" toast and posts SKIP_WAITING), so a running
 * tab never ends up with HTML from one deploy and chunks from another.
 */
const VERSION = "nv-dev";
const SHELL = [
  "/",
  "/analyze/",
  "/dashboard/",
  "/planner/",
  "/chat/",
  "/profile/",
  "/privacy/",
  "/terms/",
  "/support/",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
];
const SECRET_HEADERS = ["authorization", "x-api-key", "x-goog-api-key", "api-key"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)));
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isCacheable(request, url) {
  if (request.method !== "GET" || url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/api/") || url.searchParams.has("key")) return false;
  if (SECRET_HEADERS.some((h) => request.headers.has(h))) return false;
  if (request.headers.has("range")) return false;
  return true;
}

/** Static export: query strings (e.g. Next's `_rsc`) never change content. Key on the path only. */
function cacheKey(url) {
  return url.origin + url.pathname;
}

function store(key, res) {
  if (!res || !res.ok || res.type !== "basic") return;
  const copy = res.clone();
  caches.open(VERSION).then((c) => c.put(key, copy));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (!isCacheable(request, url)) return;
  const key = cacheKey(url);

  // Hashed build assets are immutable: cache-first.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(key).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            store(key, res);
            return res;
          }),
      ),
    );
    return;
  }

  // Pages and other files: network-first, falling back to cache when offline.
  event.respondWith(
    fetch(request)
      .then((res) => {
        store(key, res);
        return res;
      })
      .catch(() =>
        caches.match(key).then((hit) => {
          if (hit) return hit;
          // Only page navigations fall back to the app shell; never serve HTML for a script/data request.
          if (request.mode === "navigate") return caches.match("/");
          return Response.error();
        }),
      ),
  );
});
