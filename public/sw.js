// Offline support. The app shell and every asset are cached the first time they are fetched, so after one
// online visit the game (and its local IndexedDB save) works with no network.
// Bump VERSION to drop old caches after changing this file.
const VERSION = "v1";
const CACHE = `daemon-daycare-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(["./", "manifest.webmanifest", "icons/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("daemon-daycare-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  // stale-while-revalidate: instant from cache, refreshed in the background; falls back to cache when offline
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => undefined);
      if (cached) {
        void network;
        return cached;
      }
      return (await network) ?? (req.mode === "navigate" ? await cache.match("./") : undefined) ?? Response.error();
    }),
  );
});
