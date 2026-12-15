/* Development-only service worker.
 * CRA's production service worker is only generated during `npm run build`,
 * so on `npm start` we register this lightweight network-first worker instead.
 * It makes the dev server a valid installable PWA without caching stale
 * webpack dev bundles.
 */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never intercept webpack HMR / dev-server internals.
  if (url.pathname.startsWith('/static/') && url.searchParams.has('hot')) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open('armagram-dev-v1').then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
