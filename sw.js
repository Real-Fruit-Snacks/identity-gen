const VERSION = "1.14.2";
const CACHE_PREFIX = "identity-gen-";
const CACHE = CACHE_PREFIX + "rfs3-art-" + VERSION;
const ASSETS = [
  "./", "./index.html", "./manifest.json", "./icon.svg", "./favicon.ico",
  "./download/index.html",
  "./icons/favicon-16.png", "./icons/favicon-32.png", "./icons/favicon-48.png",
  "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./fonts/big-shoulders-stencil-latin-ext.woff2", "./fonts/big-shoulders-stencil-latin.woff2",
  "./fonts/albert-sans-latin-ext.woff2", "./fonts/albert-sans-latin.woff2",
  "./fonts/azeret-mono-latin-ext.woff2", "./fonts/azeret-mono-latin.woff2",
  "./assets/rfs.css", "./assets/rfs-components.css", "./assets/identity.css",
  "./assets/rfs-motion.js", "./assets/illustrations.js", "./assets/avatars.js",
  "./assets/afterglow-dark.webp", "./assets/afterglow-light.webp"
];
const files = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(path => new Request(path, { cache: "reload" })))));
});

self.addEventListener("activate", event => {
  // Cache storage is shared by every app hosted on the same Pages origin.
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

// Only cache the assets listed above. Never turn an offline image, script or
// neighboring application request into an HTML response.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.hash = "";
  url.search = "";
  if (!files.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let response;
    try {
      response = await fetch(request);
      if (response.ok) {
        if (!new URL(request.url).search) {
          try { await cache.put(url.href, response.clone()); } catch { /* Keep serving if storage is full. */ }
        }
        return response;
      }
    } catch { /* Fall back to the last successful response. */ }
    return await cache.match(url.href) || response || Response.error();
  })());
});
