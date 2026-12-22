// Офлайн для приложения «Фикх» (папка fiqh/). Своя копия файлов: страница, стили, скрипты и общие данные из корня
// сайта (../data-*.js, ../data-fiqh.js). Файлы открываются сразу из копии, а в фоне сверяются с сервером —
// со следующего запуска уже новая версия. Кэш сайта («quran-app-shell-…») не трогаем.
const CACHE = 'fiqh-shell-main';
const CORE = ['./', './index.html', './fiqh.css', './fiqh.js', './amiri.woff2', './manifest.json', './icon-192.png', '../data-fiqh.js', '../data-fiqh-book.js', '../data-hadith-full.js', '../data-islamic-knowledge.js', '../data-app-settings.js'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'no-cache' })).catch(() => {})))));
});
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.url.indexOf(self.location.origin + '/') !== 0) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = req.mode === 'navigate' ? new Request(new URL(req.url).pathname) : req;
    const hit = await cache.match(key, { ignoreSearch: true });
    const net = fetch(req, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { if (r && r.ok) cache.put(key, r.clone()).catch(() => {}); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => cache.match(key, { ignoreSearch: true }).then(r => r || Response.error()));
  })());
});
