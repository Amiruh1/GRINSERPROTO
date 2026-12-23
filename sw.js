// Grinser · service worker de la app (PWA / Google Play).
// Estrategia: siempre la red primero, para que la tienda muestre precios, stock y código al día
// (igual que el «Cache-Control: no-cache» de /js y /css). La copia guardada solo se usa sin conexión.
// Nunca toca otras direcciones (Apps Script, Culqi, Google Fonts): esas peticiones van directo a la red.
const CACHE = 'grinser-v1';
const OFFLINE = '/offline.html';
const PRECARGA = [OFFLINE, '/css/styles.css', '/img/app/icon-192.png', '/img/logo-grinser1-azul.webp'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECARGA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === 'basic') {
          const copia = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copia));
        }
        return res;
      })
      .catch(async () => {
        const guardada = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
        if (guardada) return guardada;
        if (req.mode === 'navigate') return caches.match(OFFLINE);
        return Response.error();
      })
  );
});
