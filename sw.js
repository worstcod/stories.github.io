// RetroStories Service Worker — Offline-First E-Ink Archive

const CACHE_NAME = "retrostories-pwa-v4";

const NETWORK_FIRST_PATHS = new Set([
  "/",
  "/index.html",
  "/style.css",
  "/app.js",
  "/story-meta.js",
  "/manifest.webmanifest"
]);

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./stories-index.js",
  "./story-meta.js",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./stories/osho.js",
  "./stories/zen.js",
  "./stories/jk.js",
  "./stories/sadhguru.js",
  "./stories/aesop.js",
  "./stories/nasruddin.js",
  "./stories/jataka.js",
  "./stories/panchatantra.js",
  "./stories/vikram-betal.js",
  "./stories/sufi.js",
  "./stories/taoist.js",
  "./stories/hasidic.js",
  "./stories/african.js",
  "./stories/japanese.js",
  "./stories/bible-torah.js",
  "./stories/mahabharata.js",
  "./stories/ramayana.js",
  "./stories/upanishad.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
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
      if (networkRes && (networkRes.ok || networkRes.type === "opaque")) {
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
  const isSameOrigin = url.origin === self.location.origin;
  const isGoogleFonts =
    url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

  if (!isSameOrigin && !isGoogleFonts) return;

  if (event.request.mode === "navigate") {
    event.respondWith(networkFirst(event, "./index.html"));
    return;
  }

  const normalizedPath = url.pathname.replace(/^\/stories\.github\.io/, "");
  if (isSameOrigin && NETWORK_FIRST_PATHS.has(normalizedPath)) {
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
