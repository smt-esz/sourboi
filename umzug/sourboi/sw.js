// Ersetzt den alten Service Worker unter /sourboi/, lädt offene Fenster neu und meldet sich ab.
// Löscht nur die Zwischenspeicher der alten App, keine Nutzerdaten (localStorage bleibt).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('sourboi-cache-')).map((k) => caches.delete(k)));
    await self.clients.claim();
    const open = await self.clients.matchAll({ type: 'window' });
    await self.registration.unregister();
    open.forEach((c) => c.navigate(c.url).catch(() => {}));
  })());
});
