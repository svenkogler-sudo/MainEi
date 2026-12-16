'use strict';
const PREFIX = 'mainei-static-';
const CACHE = PREFIX + '__VERSION__';
const FILES = __FILES__;
const root = new URL('./', self.location.href);
const shell = root.href;
const urls = new Set(FILES.map(f => new URL(f === 'index.html' ? './' : f, root).href));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...urls].map(url => new Request(url, {cache:'reload'})));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== root.origin) return;
  const u = new URL(req.url);
  if (req.mode === 'navigate' && (u.pathname === root.pathname || u.pathname === new URL('index.html', root).pathname)) {
    event.respondWith(caches.open(CACHE).then(async c => (await c.match(shell)) || fetch(req)));
  } else if (urls.has(req.url)) {
    event.respondWith(caches.open(CACHE).then(async c => (await c.match(req)) || fetch(req)));
  }
});
