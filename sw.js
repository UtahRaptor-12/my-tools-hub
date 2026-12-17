const CACHE_NAME = 'duytools-v4.3.0';
const CORE_ASSETS = ['./', './index.html', './portal.html', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('/tools/') || url.pathname.includes('/files/')) return;

  if (
    url.pathname.endsWith('manifest.json') ||
    url.pathname.endsWith('manifest-admin.json') ||
    url.pathname.endsWith('version.json') ||
    url.pathname.endsWith('data/portal-meta.json') ||
    url.pathname.endsWith('data/tools.json') ||
    url.pathname.endsWith('data/token-vault.json')
  ) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
    return;
  }

  const isNav = event.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/portal.html');
  if (isNav) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            const key = url.pathname.endsWith('/portal.html') ? './portal.html' : './index.html';
            caches.open(CACHE_NAME).then((c) => c.put(key, copy).catch(() => {}));
          }
          return res;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html', { ignoreSearch: true })))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request, { ignoreSearch: true }).then((cached) => {
        const netPromise = fetch(event.request)
          .then((res) => {
            if (res && res.ok && res.type === 'basic') {
              cache.put(event.request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || netPromise;
      })
    )
  );
});
