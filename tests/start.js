// Start der App: sofort vom Gerät, auch bei hängendem Netz. Updates kommen trotzdem an. Eigener Server.
//   node tests/start.js [Ordner]   (mit SLOW=1 nur messen, wie lange der Start bei 5 s Netzverzögerung dauert)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..')), V = /const VERSION = '(v\d+(?:\.\d+)*)'/;
let delay = 0, edit = (n, t) => t;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => setTimeout(() => {
  const n = q.url.split('?')[0].replace('/sourboi/', '') || 'index.html', f = path.join(root, n);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  const text = /\.(html|js)$/.test(n); r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain', 'Cache-Control': 'max-age=0, must-revalidate' });
  r.end(text ? edit(n, fs.readFileSync(f, 'utf8')) : fs.readFileSync(f));
}, delay));
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const U = `http://localhost:${server.address().port}/sourboi/`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 375, height: 812 } });
  let p = await c.newPage(), fails = 0; const fail = m => { fails++; console.log('FEHLER: ' + m); };
  const open = async () => { await p.close(); p = await c.newPage(); p.on('pageerror', e => fail('JS: ' + e)); const t = Date.now(); await p.goto(U, { waitUntil: 'commit' }); await p.waitForSelector('#main h2'); return Date.now() - t; };
  const ver = async () => { await p.click('.tabs [data-arg="problem"]'); return /DoughBoi (v\d+(?:\.\d+)*)/.exec(await p.textContent('#main'))[1]; };
  const settle = () => p.evaluate(() => navigator.serviceWorker.ready).then(() => p.waitForTimeout(900));
  await open(); await settle(); delay = 5000; const slow = await open(); console.log(`Start bei 5 s Netzverzögerung: ${slow} ms`);
  if (!process.env.SLOW) {
    if (slow > 1500) fail('Start wartet auf das Netz');
    delay = 0; await p.waitForTimeout(5200);
    const now = V.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))[1];
    if (V.exec(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'))[1] !== now) fail('VERSION in sw.js und index.html verschieden');
    const swap = (n, t, v) => t.replace(V, `const VERSION = '${v}'`);
    // GitHub liefert schon die neue sw.js, aber noch die alte Seite: nichts übernehmen
    edit = (n, t) => n === 'sw.js' ? swap(n, t, 'v998') : t; await open(); await settle(); await open(); if (await ver() !== now) fail('Halbes Update übernommen');
    if ((await p.evaluate(() => caches.keys())).some(k => k.includes('998'))) fail('Halbes Update gespeichert');
    const press = async () => { await p.click('.tabs [data-arg="problem"]'); await p.click('#main [data-act="update"]'); }, said = t => p.waitForFunction(x => document.getElementById('toast').textContent.includes(x), t, { timeout: 8000 }).catch(() => fail('Knopf meldet nicht: ' + t));
    await press(); await said('nicht geklappt'); if (await ver() !== now) fail('Knopf übernimmt halbes Update');
    edit = (n, t) => t; await open(); await press(); await said('neueste Version');
    // Knopf holt das Update und lädt neu
    edit = (n, t) => swap(n, t, 'v998'); await press(); await said('Neue Version v998'); if (await ver() !== 'v998') fail('Knopf bringt das Update nicht: ' + await ver());
    // Ohne Knopf: kein Neuladen von selbst, erst beim nächsten Öffnen
    edit = (n, t) => swap(n, t, 'v999'); await open(); await p.click('.tabs [data-arg="brot"]'); await p.click('#main [data-act="openPreset"] >> nth=0'); await p.waitForTimeout(2500);
    if (!(await p.locator('#push [data-act="bakeNow"]').count())) fail('Update wirft einen aus dem Rezept');
    await open(); if (await ver() !== 'v999') fail('Update beim nächsten Öffnen fehlt: ' + await ver());
    const k = await p.evaluate(() => caches.keys()); if (k.length !== 1) fail('Alte Zwischenspeicher bleiben: ' + k);
    await c.setOffline(true); await open(); if (await ver() !== 'v999') fail('Ohne Netz'); await press(); await said('Kein Internet');
  }
  console.log(`Start geprüft, ${fails} Fehler`); await b.close(); server.close(); process.exit(fails ? 1 : 0);
})();
