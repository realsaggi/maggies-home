// Zuerst das Netz (immer aktuell), ohne Empfang der letzte Stand.
const N = 'maggie-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('maggie-') && x !== N).map((x) => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(N).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request)));
});
