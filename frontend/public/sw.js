/* SOLVENN Academy — PWA Install & Background Push Notification Service Worker */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

/* Lightweight network passthrough handler (enables native PWA installability without stale-cache issues) */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith(self.location.origin)) return;
  event.respondWith(
    fetch(event.request).catch(() =>
      event.request.mode === 'navigate'
        ? new Response(
            '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SOLVENN — Offline</title><style>body{font-family:system-ui,sans-serif;background:#F6F7FF;color:#18246A;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center}.card{background:#fff;border:1px solid #DCE0FA;border-radius:20px;padding:32px;max-width:380px}h1{margin:0 0 8px;font-size:20px}p{color:#6B7299;font-size:14px;line-height:1.5}</style></head><body><div class="card"><h1>You are offline</h1><p>Reconnect to the internet to continue using SOLVENN Technology Academy.</p></div></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          )
        : Response.error()
    )
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'SOLVENN Academy',
    body: 'You have a new notification on SOLVENN.',
    url: '/',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    tag: 'solvenn-general',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon || '/icons/icon-192.png',
    badge: payload.badge || '/icons/badge-96.png',
    tag: payload.tag || 'solvenn-general',
    renotify: true,
    vibrate: [160, 80, 160],
    timestamp: payload.timestamp || Date.now(),
    data: {
      url: payload.url || '/',
    },
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetPath = event.notification?.data?.url || '/';
  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(targetUrl).catch(() => client);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
