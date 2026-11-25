/* Aapda Saathi service worker.
 * - Precaches the app shell on install.
 * - Same-origin GET requests (JS bundles, fonts incl. Noto Naskh, images) are
 *   network-first and cached, so after one online visit the app and the saved
 *   plan (stored in localStorage) open offline.
 * - Never caches /api/* (family data is POSTed and must not be stored) or
 *   cross-origin weather requests (forecast cache lives in app storage).
 */
const CACHE = `aapda-saathi-${self.__SAATHI_VERSION__ || 'preview-v2'}`;
const SHELL = self.__SAATHI_ASSETS__ || ['/', '/manifest.json', '/icon-512.png'];

self.addEventListener('install', (e) => {
  // Fail installation if precaching is incomplete; never claim an offline-ready shell with missing code/fonts.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('aapda-saathi-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('expo-platform')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/manifest') return;
  if (url.pathname.includes('hot-update') || url.pathname.startsWith('/_expo/ws') || url.pathname.startsWith('/message')) return;

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((hit) => {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('/').then((r) => r || Response.error());
          return Response.error();
        }),
      ),
  );
});
