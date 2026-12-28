/* Offline-Speicher: erst Netz, sonst gespeicherte Fassung. Löscht nur eigene alte Speicher. */
const PRE = 'smarthome40-', NAME = PRE + '1.4.4';
const D = ['./', 'index.html', 'style.css', 'daten.js', 'spiel.js', 'plan.js', 'planer.js', 'bild.js', 'ui.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(D)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PRE) && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(e.request, k))); } return r; })
    .catch(() => caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error())))));
});
