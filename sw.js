// Offline support. Keep VERSION equal to APP_VERSION in js/version.js, so phones pick up new files.
const VERSION = 'v5.10.0';
const SHELL = [
  './', 'index.html', 'css/style.css', 'js/app.js', 'js/engine.js', 'js/content.js', 'js/ics.js', 'js/version.js', 'js/texts.js', 'js/store.js', 'js/bakes.js',
  'favicon.svg', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
];

// Take every file straight from the server (not the browser's short-term cache, which GitHub Pages
// keeps for up to 10 minutes), so a new version never starts with old code.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (key, res) => {
  if (res.ok || res.type === 'opaque') {
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(key, copy));
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !isFont) return;

  // Fonts never change: cached copy first.
  if (isFont) {
    e.respondWith(caches.match(req).then((cached) => cached || fetch(req).then((res) => keep(req, res))));
    return;
  }

  // The site's own files: always ask the server first (a quick check when nothing changed),
  // and use the saved copy only when there is no connection, for example in the kitchen.
  const key = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith(fetch(req, { cache: 'no-cache' })
    .then((res) => keep(key, res))
    .catch(() => caches.match(key, { ignoreSearch: true })));
});
