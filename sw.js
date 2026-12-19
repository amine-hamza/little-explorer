// Service worker: caches the whole app so it works offline after the first visit.
const VERSION = 'explorer-1b41c711b8';
const FILES = [
"./",
"./core/app.js",
"./core/core.css",
"./core/i18n.js",
"./core/sfx.js",
"./core/speech.js",
"./core/store.js",
"./core/ui.js",
"./icons/apple-touch-icon.png",
"./icons/icon-192.png",
"./icons/icon-512-maskable.png",
"./icons/icon-512.png",
"./index.html",
"./manifest.webmanifest",
"./modules/flags/data/countries.json",
"./modules/flags/data/flags.json",
"./modules/flags/data/world.json",
"./modules/flags/flags.css",
"./modules/flags/flags.js",
"./modules/quran/data/quran.json",
"./modules/quran/fonts/amiri-quran.woff2",
"./modules/quran/quran.css",
"./modules/quran/quran.js",
"./modules/registry.js",
"./vendor/d3-array.min.js",
"./vendor/d3-geo.min.js",
"./vendor/topojson-client.min.js"
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && !k.startsWith('quran-audio')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && new URL(e.request.url).origin === location.origin) {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match('./index.html'))));
});
