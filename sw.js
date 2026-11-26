/* NextUp – Service Worker: speichert die App für die Offline-Nutzung.
   Bei jedem Update die Versionsnummer erhöhen, damit neue Dateien geladen werden. */
const CACHE = 'nextup-v1.3.3';
const FILES = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/core.js', './js/sortable.js', './js/links.js', './js/week.js', './js/habits.js', './js/projects.js', './js/settings.js', './js/app.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Netzwerk zuerst (damit Updates sofort ankommen), sonst Cache */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
