// Ersetzt den alten Service Worker unter /sourboi/ und meldet sich danach selbst ab.
// Löscht nur die Zwischenspeicher der alten App, keine Nutzerdaten (localStorage bleibt).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sourboi-cache-')).map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
  );
});
