/* Treeline offline helper. Bump VERSION whenever you upload a new index.html. */
const CH = /\/dev\/$/.test(self.registration.scope) ? 'dev-' : 'live-';   // the preview copy keeps separate caches
const VERSION = CH + 'treeline-d27';
const SHELL = ['./', './index.html', './css/app.css', './css/fonts.css', './fonts/oswald-latin-500-normal.woff2', './fonts/oswald-latin-600-normal.woff2', './fonts/source-sans-3-latin-400-normal.woff2', './fonts/source-sans-3-latin-600-normal.woff2', './fonts/source-sans-3-latin-700-normal.woff2', './js/config.js', './js/core.js', './js/util.js', './js/data.js', './js/hunt.js', './js/thermals.js', './js/meat.js', './js/scout.js', './js/share.js', './js/fieldtest.js', './js/groupphoto.js', './js/wrapup.js', './js/aging.js', './js/bible.js', './bible/votd.json', './js/draw.js', './js/offline.js', './js/photos.js', './js/rangelog.js', './js/weather.js', './js/explain.js', './js/ui.js', './js/screens/_shared.js', './js/screens/forecast.js', './js/screens/locker.js', './js/screens/range.js', './js/screens/zero.js', './js/screens/stands.js', './js/screens/journal.js', './js/screens/stand.js', './js/screens/setup.js', './js/screens/recover.js', './js/screens/scout.js', './js/main.js',
  './ammo.json', './scopes.json', './manifest.json', './icon-192.png', './icon-512.png',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/leaflet.js'];
const TILE_HOSTS = ['server.arcgisonline.com', 'tile.opentopomap.org', 'tile.openstreetmap.org', 'basemap.nationalmap.gov'];
const TILE_LIMIT = 800;   // map squares kept for offline use

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && (k.startsWith(CH) || (CH === 'live-' && k.startsWith('treeline-')))).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function trimTiles(){ const c = await caches.open('tiles'); const keys = await c.keys();
  for (let i = 0; i < keys.length - TILE_LIMIT; i++) await c.delete(keys[i]); }
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.includes('open-meteo.com')) return;                       // weather: always live (the app keeps its own copy)
  if (TILE_HOSTS.some(h => url.hostname.endsWith(h))) {                       // map squares: saved as you view them
    e.respondWith(caches.open('tiles').then(async c => {
      const saved = await caches.open('offline-tiles').then(o => o.match(req.url)); if (saved) return saved;   // areas you chose to save
      const hit = await c.match(req); if (hit && !(req.mode === 'cors' && hit.type === 'opaque')) return hit;   // sealed copies can't answer a readable request
      const res = await fetch(req); if (res.ok || res.type === 'opaque') { c.put(req, res.clone()); trimTiles(); } return res; }));
    return;
  }
  if (url.origin === location.origin && /\/bible\/(kjv|web)\.json$/.test(url.pathname)) {   // the full Bibles: kept on the phone once downloaded, through updates
    e.respondWith(caches.open('bible-' + CH).then(async c => { const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }));
    return;
  }
  if (req.mode === 'navigate' || url.origin === location.origin) {             // the app itself: newest when online, saved copy offline
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {   // fonts and the map library: saved after first use
    const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })));
});
