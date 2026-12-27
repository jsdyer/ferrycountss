// Registered only on request. Limit interception to our own versioned guide files.
const prefix = 'coolcode:ferrywindow:' + self.registration.scope + ':';
const cacheName = prefix + '__ASSET_VERSION__';
const files = ['index.html','style.css','model.mjs','route.mjs','app.mjs','skyline.svg','ferry.svg','sights.svg','icon.svg']
  .map(file => new URL(file, self.registration.scope).href);

async function save() {
  const cache = await caches.open(cacheName);
  await cache.addAll(files.map(file => new Request(file, {cache: 'reload'})));
}
self.addEventListener('install', event => event.waitUntil(save().then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const src = new URL(event.request.url);
  src.search = '';
  src.hash = '';
  const url = src.href === self.registration.scope ? files[0] : src.href;
  if (!files.includes(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(url) || fetch(event.request);
  })());
});
self.addEventListener('message', event => {
  if (event.data !== 'save' || !event.ports[0]) return;
  event.waitUntil(save().then(() => event.ports[0].postMessage(true), () => event.ports[0].postMessage(false)));
});
