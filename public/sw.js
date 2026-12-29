const MEDIA_CACHE = "wakaday-media-v1";
const MAX_MEDIA_ENTRIES = 120;

function isCacheableMediaRequest(request, url) {
  if (request.method !== "GET") return false;
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/images/")) return true;
  return url.pathname === "/api/places" && url.searchParams.has("photo");
}

function isCacheableMediaResponse(response) {
  if (!response) return false;
  // Cache successful same-origin images or opaque cross-origin redirects followed for <img> tags.
  return response.ok || response.type === "opaque";
}

async function trimMediaCache(cache) {
  const keys = await cache.keys();
  const excess = keys.length - MAX_MEDIA_ENTRIES;
  if (excess <= 0) return;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names.filter((name) => name.startsWith("wakaday-media-") && name !== MEDIA_CACHE)
        .map((name) => caches.delete(name)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (!isCacheableMediaRequest(request, url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(MEDIA_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (isCacheableMediaResponse(response)) {
      event.waitUntil((async () => {
        await cache.put(request, response.clone());
        await trimMediaCache(cache);
      })());
    }
    return response;
  })());
});
