/* D&G Automotriz — service worker mínimo para instalabilidad PWA.
   Solo cachea archivos estáticos del mismo origen (app shell e imágenes).
   Los datos de la app viven en localStorage, nunca en la caché.
   Bump CACHE_NAME en cada publicación para que la versión nueva se active
   y se borren las cachés viejas. */
const CACHE_NAME = 'dgapp-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './assets/dg_app_icon_round_vino_192.png',
  './assets/dg_app_icon_round_vino_512.png',
  './assets/dg-logo-oficial.png',
  './assets/logo-ticket-redondo.png',
  './assets/logo-jm.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // Solo GET del mismo origen. Nunca POST ni peticiones a otros dominios.
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Navegación (index.html): red primero, caché como respaldo.
  // Así cada publicación se ve de inmediato y nunca queda un index.html viejo.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Archivos estáticos del mismo origen: caché primero, red como respaldo.
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
