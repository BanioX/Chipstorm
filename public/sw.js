// Offline-Cache: beim ersten Laden alles Nötige ablegen, danach zuerst aus dem Cache liefern und im Hintergrund auffrischen.
const CACHE = 'siliziumnacht-v2';
const CORE = ['./', './index.html', './manifest.webmanifest', './favicon.png', './assets/atlas.png', './assets/atlas.json', './assets/logo.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE);
    // gebaute Skripte und Stile aus index.html mitnehmen
    try {
      const html = await (await fetch('./index.html')).text();
      const urls = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
      await c.addAll(urls);
    } catch { /* weiter ohne */ }
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
