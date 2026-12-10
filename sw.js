/* Service worker: makes the site installable and usable offline.
   App files: network first (updates show at once), cache as the offline fallback.
   Leaflet, Three.js and web fonts: cache first. Map tiles are not cached (OSM tile policy). */
const CACHE = 'teaenc-v6';
const SHELL = [
  './', 'index.html', 'css/style.css', 'js/teas.js', 'js/catalog.js', 'js/tutorials.js', 'js/stage3d.js', 'js/share.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/favicon-32.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://unpkg.com/three@0.168.0/build/three.module.min.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === location.origin;
  const lib = url.hostname === 'unpkg.com' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!own && !lib) return; // tiles and anything else: straight to the network
  // Shared-tea link pages (t/...) and their preview images (share/...) are for link previews: never cached,
  // and a visit to t/... must not be stored as the app's index.html
  if (own && /\/(t|share)\/[^/]+$/.test(url.pathname)) return;

  e.respondWith(caches.open(CACHE).then(async cache => {
    const key = req.mode === 'navigate' ? 'index.html' : req;
    if (lib) { // versioned library: cache first
      const hit = await cache.match(key);
      if (hit) return hit;
    }
    try { // own files: network first, so updates show at once; the cache is the offline fallback
      const res = await fetch(req, own ? { cache: 'no-cache' } : undefined);
      if (res.ok || (lib && res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(key, { ignoreSearch: own });
      if (hit) return hit;
      throw err;
    }
  }));
});
