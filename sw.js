const CACHE = 'runlift-v4';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('runlift-') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate') {
      const page = new URL('./index.html', self.registration.scope);
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response.ok && (url.pathname === page.pathname || url.pathname === new URL('./', page).pathname)) {
          try {
            await cache.put(page.href, response.clone());
          } catch {
            // The online page still works if offline storage is unavailable.
          }
        }
        return response;
      } catch (error) {
        const offline = await cache.match(page.href);
        if (offline) return offline;
        throw error;
      }
    }
    return (await cache.match(request)) || fetch(request);
  })());
});
