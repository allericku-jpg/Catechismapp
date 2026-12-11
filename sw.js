const CACHE_NAME = "domus-fidei-v2";
const CORE_ASSETS = ["./", "./index.html", "./manifest.json"];

function renderCrucifixPng(size) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#6e1616";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "#c89d28";
  ctx.lineWidth = Math.max(4, size * 0.03);
  ctx.strokeRect(size * 0.04, size * 0.04, size * 0.92, size * 0.92);

  // Gold Cross
  ctx.fillStyle = "#f6dc8b";
  const vW = size * 0.09;
  const vH = size * 0.68;
  ctx.fillRect((size - vW) / 2, size * 0.16, vW, vH);

  const hW = size * 0.48;
  const hH = size * 0.09;
  ctx.fillRect((size - hW) / 2, size * 0.34, hW, hH);

  // White Corpus silhouette
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(size / 2, size * 0.33, size * 0.042, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillRect(size * 0.47, size * 0.39, size * 0.06, size * 0.22);

  return canvas.convertToBlob({ type: "image/png" }).then(
    (blob) =>
      new Response(blob, {
        status: 200,
        headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000" }
      })
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : Promise.resolve())))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  if (url.pathname.endsWith("/icon-192.png")) {
    event.respondWith(renderCrucifixPng(192));
    return;
  }
  if (url.pathname.endsWith("/icon-512.png")) {
    event.respondWith(renderCrucifixPng(512));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((resp) => {
          if (resp && resp.status === 200 && url.origin === self.location.origin) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return resp;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
