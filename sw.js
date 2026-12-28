const CACHE_NAME = 'doughboi-cache-v24';
const FILES_TO_CACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './dough.png'
];

// Eigene ältere Zwischenspeicher. Den der alten Pizza-App (doughboi-1.3.0) erst, wenn diese App unter /doughboi/ läuft.
const OLD = self.registration.scope.endsWith('/doughboi/') ? /^(sourboi-cache-|doughboi-cache-|doughboi-\d)/ : /^(sourboi-cache-|doughboi-cache-)/;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_CACHE)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Nur eigene Caches löschen: andere Apps unter derselben Adresse teilen sich den Speicher
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && OLD.test(k)).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Netzwerk zuerst, damit Updates ankommen. Ohne Netz kommt die Kopie aus dem Cache.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response.ok) { // keine Fehlerseiten merken
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
      }
      return response;
    }).catch(() => caches.open(CACHE_NAME).then((cache) => cache.match(event.request)).then((hit) => hit || Response.error())) // nur der eigene Speicher, andere Apps liegen unter derselben Adresse
  );
});
