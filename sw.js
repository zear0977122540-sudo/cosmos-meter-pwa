const CACHE_NAME = 'cosmos-meter-pwa-v2';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles/theme.css',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './js/app.js',
  './js/icons.js',
  './js/storage.js',
  './js/data/taiwanTariffs.js',
  './js/engine/gpsFilter.js',
  './js/engine/fareCalculator.js',
  './js/engine/gpsSimulator.js',
  './js/engine/meterController.js',
  './js/views/meterView.js',
  './js/views/tariffView.js',
  './js/views/settingsView.js',
  './js/views/mapWidget.js',
  './js/views/statsPanel.js',
  './js/views/tripsView.js',
  './js/views/tripDetailModal.js',
  './js/views/timeCameraView.js',
  './js/views/dispatchView.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL.map((asset) =>
            cache.add(new Request(asset, { cache: 'reload' })).catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Cross-origin (map tiles, Nominatim, Leaflet CDN): network-first with cache fallback
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && (response.ok || response.type === 'opaque')) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error()))
    );
    return;
  }

  // Same-origin app shell: network-first (always fresh online) with instant cache fallback offline
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return Response.error();
        })
      )
  );
});
