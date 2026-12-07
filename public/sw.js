// NEXUS//WORKS service worker — caches the app shell so the installed app
// opens instantly, and shows a useful screen when the local runtime is down.
// API traffic (missions, files, SSE streams) is never cached or intercepted.

const VERSION = 'nexus-shell-v5';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './offline.html',
  './icons/favicon-32.png',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      await Promise.all(
        SHELL.map((url) =>
          cache.add(new Request(url, { cache: 'no-cache' })).catch(() => {
            /* a missing shell asset must not block installation */
          })
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

async function shellResponse() {
  const cache = await caches.open(VERSION);
  return (await cache.match('./index.html')) || (await cache.match('./offline.html')) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // never touch the runtime or its streams

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            const cache = await caches.open(VERSION);
            cache.put('./index.html', fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          return shellResponse();
        }
      })()
    );
    return;
  }

  // Network-first so edits on disk always win, cache as the offline fallback.
  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) cache.put(request, fresh.clone()).catch(() => {});
        return fresh;
      } catch {
        return (await cache.match(request)) || Response.error();
      }
    })()
  );
});
