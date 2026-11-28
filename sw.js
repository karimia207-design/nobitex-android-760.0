/* Nobitex v7.6.0 browser/PWA shell.
 * The service worker caches only static app assets. It does NOT scan markets.
 * Notifications are shown when the running page sends them, or when an external
 * Web Push sender delivers a push event (no push sender is bundled here).
 */
const CACHE_NAME = 'nobitex-v760-browser-shell-v1';
const SHELL = [
  './', './index.html', './mobile-index.html', './manifest.webmanifest',
  './icon.svg', './native-bridge.js', './nobitex-account.js',
  './vendor-lightweight-charts.js', './app.js', './pwa-register.js', './VERSION.txt'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('nobitex-v7') || key.startsWith('nobitex-v760-'))
        .filter(key => key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Keep market/API traffic network-only. Cache only same-origin app shell assets.
  const isShellAsset = SHELL.some(path => new URL(path, self.registration.scope).pathname === url.pathname);
  if (!isShellAsset && !url.pathname.endsWith('.css')) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: 'no-store' });
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        return (await caches.match('./index.html')) || Response.error();
      }
      return Response.error();
    }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL('./index.html', self.registration.scope).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if ('focus' in client) {
        await client.focus();
        if ('navigate' in client && client.url !== target) await client.navigate(target);
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});

// Optional handler for a future push sender. No push subscription or backend is
// created by this package, so this event remains dormant unless a push is sent.
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const title = String(payload.title || 'هشدار نوبیتکس');
  const options = {
    body: String(payload.body || 'برای مشاهده وضعیت بازار، برنامه را باز کنید.'),
    icon: './icon.svg', badge: './icon.svg',
    tag: String(payload.tag || 'nobitex-background-push'),
    renotify: false, requireInteraction: true,
    data: { url: './index.html' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
