// VERSION muss zu VERSION in index.html passen, sonst wird das Update nicht übernommen.
const VERSION = 'v25';
// Name nach Adresse: /sourboi/ und /doughboi/ teilen sich den Speicher des Browsers
const APP = self.registration.scope.endsWith('/sourboi/') ? 'sourboi' : 'doughboi';
const CACHE_NAME = `${APP}-cache-${VERSION}`;
const FILES = ['./index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './dough.png'];
// Eigene ältere Zwischenspeicher. Den der alten Pizza-App (doughboi-1.3.0) erst, wenn diese App unter /doughboi/ läuft.
const OLD = APP === 'sourboi' ? /^(sourboi|doughboi)-cache-/ : self.registration.scope.endsWith('/doughboi/') ? /^(sourboi-cache-|doughboi-cache-|doughboi-\d)/ : /^doughboi-cache-/;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const got = await Promise.all(FILES.map(async (f) => {
      const r = await fetch(new Request(f, { cache: 'reload' }));
      if (!r.ok) throw new Error(f);
      return new Response(await r.blob(), { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } }); // gleich ganz lesen, sonst blockieren sich die Downloads
    }));
    // GitHub kann kurz nach dem Veröffentlichen noch die alte Seite liefern. Dann abbrechen, der nächste Versuch holt es nach.
    if (!(await got[0].clone().text()).includes(`const VERSION = '${VERSION}'`)) throw new Error('index.html ist noch nicht so weit');
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(FILES.map((f, i) => cache.put(f, got[i])));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME && OLD.test(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Sofort vom Gerät, ohne auf das Netz zu warten. Neue Versionen kommen über eine neue sw.js (siehe install).
self.addEventListener('fetch', (event) => {
  const q = event.request, url = new URL(q.url);
  if (q.method !== 'GET' || url.origin !== self.location.origin || url.pathname === self.location.pathname) return; // sw.js selbst immer aus dem Netz
  const root = new URL('./', self.location).pathname, page = q.mode === 'navigate' && (url.pathname === root || url.pathname === root + 'index.html');
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(page ? './index.html' : q, { ignoreSearch: true })) || fetch(q);
  })());
});
