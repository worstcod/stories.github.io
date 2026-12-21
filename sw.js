// RetroStories Service Worker — Offline-First E-Ink Archive

const CACHE_NAME = "retrostories-pwa-v7";

const NETWORK_FIRST_PATHS = new Set([
  "/",
  "/index.html",
  "/fonts.css",
  "/style.css",
  "/app.js",
  "/story-meta.js",
  "/manifest.webmanifest",
  "/data/stories-manifest.js",
  "/js/storage.js",
  "/js/loader.js",
  "/js/modals.js",
  "/js/discovery.js",
  "/js/filters.js",
  "/js/reader.js"
]);

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./fonts.css",
  "./style.css",
  "./app.js",
  "./story-meta.js",
  "./manifest.webmanifest",
  "./data/stories-manifest.js",
  "./js/storage.js",
  "./js/loader.js",
  "./js/modals.js",
  "./js/discovery.js",
  "./js/filters.js",
  "./js/reader.js",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./fonts/vt323-normal-400-latin.woff2",
  "./fonts/courier-prime-normal-400-latin.woff2",
  "./fonts/courier-prime-normal-700-latin.woff2",
  "./fonts/courier-prime-italic-400-latin.woff2",
  "./fonts/eb-garamond-normal-400-800-latin.woff2",
  "./fonts/eb-garamond-italic-400-800-latin.woff2",
  "./fonts/inter-normal-400-latin.woff2"
];

const COLLECTION_DATA_ASSETS = [
  "./data/collections/osho.json",
  "./data/collections/zen.json",
  "./data/collections/jk.json",
  "./data/collections/sadhguru.json",
  "./data/collections/aesop.json",
  "./data/collections/nasruddin.json",
  "./data/collections/jataka.json",
  "./data/collections/panchatantra.json",
  "./data/collections/vikram-betal.json",
  "./data/collections/sufi.json",
  "./data/collections/taoist.json",
  "./data/collections/hasidic.json",
  "./data/collections/african.json",
  "./data/collections/japanese.json",
  "./data/collections/bible-torah.json",
  "./data/collections/mahabharata.json",
  "./data/collections/ramayana.json",
  "./data/collections/upanishad.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => {
        // Warm offline story JSON archive asynchronously after core app shell is cached
        return caches.open(CACHE_NAME).then((cache) => cache.addAll(COLLECTION_DATA_ASSETS).catch(() => {}));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function networkFirst(event, cacheKeyRequest) {
  const key = cacheKeyRequest || event.request;
  return fetch(event.request)
    .then((networkRes) => {
      if (networkRes && networkRes.ok) {
        const clone = networkRes.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(key, clone));
      }
      return networkRes;
    })
    .catch(() => caches.match(key, { ignoreSearch: true }).then((cached) => cached || Response.error()));
}

function staleWhileRevalidate(event, cacheKeyRequest) {
  const key = cacheKeyRequest || event.request;
  const networkUpdate = fetch(event.request)
    .then((networkRes) => {
      if (networkRes && networkRes.ok) {
        const clone = networkRes.clone();
        return caches.open(CACHE_NAME)
          .then((cache) => cache.put(key, clone))
          .then(() => networkRes);
      }
      return networkRes;
    })
    .catch(() => undefined);

  event.waitUntil(networkUpdate);

  return caches.match(key, { ignoreSearch: true }).then((cached) => {
    return cached || networkUpdate.then((res) => res || Response.error());
  });
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const normalizedPath = url.pathname.replace(/^\/stories\.github\.io/, "");
  if (event.request.mode === "navigate") {
    // Allow static SEO story pages (/stories/<col>/<slug>/) to serve independently while falling back to cached shell offline
    const fallbackUrl = normalizedPath.startsWith("/stories/") ? event.request : "./index.html";
    event.respondWith(networkFirst(event, fallbackUrl));
    return;
  }

  if (NETWORK_FIRST_PATHS.has(normalizedPath)) {
    event.respondWith(networkFirst(event));
    return;
  }

  event.respondWith(staleWhileRevalidate(event));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const storyId = event.notification && event.notification.data && event.notification.data.storyId;
  const targetUrl = storyId ? `./index.html?story=${encodeURIComponent(storyId)}` : "./index.html";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.focus();
          if (storyId) {
            client.postMessage({ type: "LOAD_STORY", storyId });
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
