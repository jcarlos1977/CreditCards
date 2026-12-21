// sw.js — Service worker: permite instalar la app y abrirla sin internet.
// Siempre busca primero la versión nueva en internet; la copia guardada
// solo se usa cuando no hay conexión.

const CACHE = 'mi-tarjeta';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // Solo archivos de la app (no Firebase, no Google Fonts) y solo GET
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // version.json siempre directo de internet
  if (url.pathname.endsWith('version.json')) return;

  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(resp => {
        if (resp && resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE).then(c => c.put(req, copia));
        }
        return resp;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});