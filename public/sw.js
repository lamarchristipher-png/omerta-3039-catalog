const CACHE_NAME = "omerta-3039-catalog-v20261216032447";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./catalog.json",
  "./manifest.webmanifest",
  "./images/og-preview.jpg",
  "./images/icon-192.png",
  "./images/icon-512.png",
  "./images/apple-touch-icon.png"
];
// AUTO-SYNC-WEBP:START
const IMAGE_ASSETS = [
  "./images/dblo-back.webp",
  "./images/dblo-detailed.webp",
  "./images/dblo-front.webp",
  "./images/heather-grey-heavyweight-boxy-t-shirt-back.webp",
  "./images/omerta-3039-split.webp",
  "./images/omr-04-tee-back.webp",
  "./images/omr-04-tee-detail.webp",
  "./images/omr-04-tee-front.webp",
  "./images/omr-05-tee-back.webp",
  "./images/omr-07-tee-back.webp",
  "./images/omr-07-tee-front.webp"
];
// AUTO-SYNC-WEBP:END
const PRECACHE_ASSETS = [...CORE_ASSETS, ...IMAGE_ASSETS];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Network-first with offline cache fallback for live Google Sheets CSV sync & catalog.json
  if (url.hostname.includes("google") || url.pathname.endsWith(".csv") || url.pathname.endsWith("/catalog.json")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    // Network-first for HTML navigations so PWA shell never stays stale online
    if (req.mode === "navigate" || url.pathname === "/" || url.pathname.endsWith("/index.html")) {
      event.respondWith(
        fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
      );
      return;
    }

    // Stale-while-revalidate for same-origin static assets & versioned garment WebPs
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
