// Spielt den Umzug von /sourboi/ nach /doughboi/ durch, eigener Server, kein Netz nötig.
//   node tests/umzug.js [Ordner der alten Pizza-App]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), pizza = process.argv[2];
let map = { sourboi: root, doughboi: pizza };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const [, dir, ...rest] = decodeURIComponent(q.url.split('?')[0]).split('/'), f = map[dir] && path.join(map[dir], rest.join('/') || 'index.html');
  if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const U = `http://localhost:${server.address().port}`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 320, height: 700 }, acceptDownloads: true }), p = await c.newPage();
  let fails = 0; const fail = m => { fails++; console.log('FEHLER: ' + m); };
  p.setDefaultTimeout(6000); p.on('pageerror', e => fail('JS: ' + e));
  const caches = () => p.evaluate(() => window.caches.keys()), ready = () => p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise(ok => setTimeout(ok, 500))));
  if (pizza) { await p.goto(U + '/doughboi/'); await ready(); }
  await p.goto(U + '/sourboi/'); await ready();
  if (pizza && !(await caches()).some(k => /^doughboi-\d/.test(k))) console.log('Hinweis: Zwischenspeicher der alten Pizza-App fehlt schon vor dem Umzug');
  await p.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3 || '{}'), t = new Date().toISOString(); s.starters = [{ id: 'u1', name: 'Umzugsglas', type: 'weizen', starterActive: true, storageMode: 'raum', lastFeed: t, feedHistory: [], log: [{ t, k: 'feed', where: 'raum' }] }]; localStorage.sourboi_v3 = JSON.stringify(s); });
  await p.reload(); // schreibt den vollständigen Stand
  map = { sourboi: path.join(root, 'umzug/sourboi'), doughboi: root };
  // Alte App vom Home-Bildschirm: Umzugsseite mit Sicherung
  await p.goto(U + '/sourboi/?app'); await p.waitForSelector('#save'); await p.waitForTimeout(300);
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 320) fail('Umzugsseite läuft über');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  await p.evaluate(() => { navigator.canShare = () => false; });
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]), text = fs.readFileSync(await d.path(), 'utf8');
  if (JSON.parse(text).data.starters[0].name !== 'Umzugsglas') fail('Sicherung unvollständig');
  let on = true, t0 = Date.now();
  while (on && Date.now() - t0 < 6000) { on = await p.evaluate(() => navigator.serviceWorker.getRegistration('/sourboi/').then(r => !!r)); if (on) await p.waitForTimeout(100); }
  if (on) fail('Alter Service Worker bleibt angemeldet'); else if (Date.now() - t0 > 700) console.log(`Alter Service Worker nach ${Date.now() - t0} ms abgemeldet`);
  // Browser: Weiterleitung, Daten sind noch da
  await p.goto(U + '/sourboi/'); await p.waitForURL('**/doughboi/'); await p.waitForTimeout(1200);
  const first = (await p.title()) + ' / ' + (await p.locator('#tabs').count());
  await p.reload(); await p.waitForSelector('#tabs [data-arg="starter"]').catch(() => fail('Neue App erscheint nach einmal Laden nicht'));
  console.log('Erster Aufruf zeigte:', first.endsWith('1') ? 'neue App' : 'noch die alte Pizza-App');
  if (!(await p.textContent('#main')).includes('Umzugsglas')) fail('Daten fehlen unter der neuen Adresse');
  await ready(); const k = await caches(); if (k.some(x => x.startsWith('sourboi-cache-')) || !k.some(x => x.startsWith('doughboi-cache-'))) fail('Zwischenspeicher: ' + k);
  // Ein Rest der Pizza-App kann liegen bleiben. Ohne Netz muss trotzdem die neue App kommen.
  map = {}; await c.setOffline(true); await p.reload(); await p.waitForSelector('#tabs [data-arg="starter"]').catch(() => fail('Ohne Netz startet nicht die neue App')); await c.setOffline(false); map = { doughboi: root };
  // Neues Gerät oder neue Installation: leer, Sicherung einspielen
  const n = await (await b.newContext()).newPage(); await n.goto(U + '/doughboi/'); await n.click('.tabs [data-arg="problem"]'); await n.click('#main [data-arg="backup"]');
  const [f] = await Promise.all([n.waitForEvent('filechooser'), n.click('#push [data-act="backupLoad"]')]); await f.setFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await n.click('#dlg button >> nth=0'); await n.waitForFunction(() => document.getElementById('main').textContent.includes('Umzugsglas')).catch(() => fail('Einspielen in der neuen App'));
  console.log(`Umzug geprüft, ${fails} Fehler`); await b.close(); server.close(); process.exit(fails ? 1 : 0);
})();
