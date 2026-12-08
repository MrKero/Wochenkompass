/* Wochenkompass – Service Worker: hält die App offline bereit und steuert Updates.
   Bei jedem Update VERSION erhöhen (muss zu APP_VERSION in js/core.js passen). */
const VERSION = '1.9.0';
const CACHE = 'wochenkompass-v' + VERSION;
const FILES = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/core.js', './js/sortable.js', './js/links.js', './js/rte.js', './js/week.js', './js/habits.js', './js/projects.js', './js/settings.js', './js/demo.js', './js/app.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];
// Neue Version laden – aktiviert wird sie erst, wenn die App es erlaubt (automatisch oder per Knopf)
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => /^(nextup|tagwerk|wochenkompass)-/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
// Erst aus dem Speicher (schnell & offline), sonst aus dem Netz
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  if (new URL(e.request.url).pathname.endsWith('/sw.js')) return;
  e.respondWith(
    caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
      if (res && res.ok) c.put(e.request, res.clone());
      return res;
    }).catch(() => c.match('./index.html'))))
  );
});
