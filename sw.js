const CACHE = 'pebble-Pebble-Automaton-1.1.1-2026-12-26';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'links.txt', 'library/index.json', 'icons/icon-192.png', 'icons/icon-512.png', ...["js/core/engine.js", "js/core/engine_src.js", "js/core/codec.js", "js/core/store.js", "js/data/presets.js", "js/data/puzzles.js", "js/data/puzzles2.js", "js/data/catalog.js", "js/data/endless.js", "js/data/texts.js", "js/ui/icons.js", "js/ui/i18n.js", "js/ui/langs.js", "js/ui/render.js", "js/ui/editor.js", "js/ui/editor2.js", "js/ui/folders.js", "js/ui/radial.js", "js/ui/keys.js", "js/ui/userpz.js", "js/ui/snow/core.js", "js/ui/snow/pixel.js", "js/ui/snow/smooth.js", "js/ui/snow/smooth_flakes.js", "js/ui/snow/smooth_cover.js", "js/ui/snow/smooth_swipe.js", "js/app/simworker.js", "js/app/transfer.js", "js/app/libdata.js", "js/app/library.js", "js/app/main.js", "fonts/nunito-cyrillic-ext-wght-normal.woff2", "fonts/nunito-cyrillic-wght-normal.woff2", "fonts/nunito-latin-ext-wght-normal.woff2", "fonts/nunito-latin-wght-normal.woff2", "css/app.css"]];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
});
