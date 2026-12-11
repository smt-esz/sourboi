// Smoke-Test für SourBoi (ab v8, Reiter seit v10: Starter, Füttern, Rezepte, Problem). Start aus dem Repo-Ordner:
//   python3 -m http.server 8765 &   dann   node tests/smoke.js
// Prüft bei 360 px Breite: keine JS-Fehler, kein Überlauf nach rechts,
// Summenprobe (Zutaten ergeben das Teiggewicht) für alle Schnellwahl-Brote und alle
// Grundteig-Zusatz-Kombinationen mal 500/750/1000 g, Rückmeldung nach dem Backen,
// Ablauf zeitlich aufsteigend, Termin und Optimal, Backmodus, Starter anlegen und füttern.
const { chromium } = require('playwright');
const URL = process.env.SOURBOI_URL || 'http://localhost:8765/index.html';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/fonts|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  let fails = 0;
  const fail = msg => { fails++; console.log('FEHLER: ' + msg); };
  const overflow = async (where) => {
    const w = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('#push, #bake')].map(e => e.scrollWidth)));
    if (w > 361) fail(`Überlauf nach rechts (${w} px) in ${where}`);
  };
  const back = () => page.click('#push [data-act="back"]');
  const tab = async (name) => {
    while (await page.isVisible('#push')) await back();
    await page.click(`[data-act="tab"][data-arg="${name}"]`);
  };

  // Starter anlegen (schon aktiv) und füttern
  await tab('starter');
  await page.click('#mainbar [data-act="addStarter"]');
  await page.fill('[data-inp="addName"]', 'Testi');
  await page.click('[data-act="addNext"]');
  await back();
  if (!(await page.$('[data-inp="addName"]'))) fail('Zurück beim Anlegen führt nicht zum ersten Schritt');
  await page.click('[data-act="addNext"]');
  await page.click('[data-act="addOrigin"][data-arg="existing"]');
  await page.click('[data-act="addStorage"][data-arg="kuehlschrank"]');
  await page.click('[data-act="addFinish"]');
  if (!(await page.textContent('#main')).includes('Ruht im Kühlschrank')) fail('Starter aus dem Kühlschrank wird nicht als kalt angezeigt');
  await page.click('#main [data-act="feedOut"]');
  if (!(await page.textContent('#main')).includes('Frisch gefüttert')) fail('Raus und gefüttert zeigt keinen Status');
  await page.click('#main [data-act="toFridge"]');
  if (!(await page.textContent('#main')).includes('Ruht im Kühlschrank')) fail('In den Kühlschrank wirkt nicht');
  await page.click('#main [data-act="feedOut"]');
  await overflow('Heute');

  for (const t of ['starter', 'heute', 'brot', 'problem']) {
    await tab(t);
    await overflow('Reiter ' + t);
  }
  if (!(await page.textContent('#main')).includes('Schimmel')) fail('Reiter Problem zeigt den Schimmel-Hinweis nicht');
  for (const p of ['windows', 'discard', 'pizza', 'about']) {
    await tab('brot');
    await page.click(`[data-act="push"][data-arg="${p}"]`);
    await overflow('Mehr ' + p);
    await back();
  }

  await tab('brot');
  const presets = await page.$$eval('#main [data-act="openPreset"]', els => els.map(e => e.dataset.arg));
  if (presets.length < 7) fail('zu wenige Vorlagen: ' + presets.length);
  let checked = 0;
  for (const p of presets) {
    for (const w of ['500', '750', '1000']) {
      await tab('brot');
      await page.click(`#main [data-act="openPreset"][data-arg="${p}"]`);
      await page.click(`#push [data-act="weightSet"][data-arg="${w}"]`);
      const res = await page.evaluate(() => {
        const num = s => (s.match(/[\d.]+/g) || []).map(Number).reduce((a, b) => a + b, 0);
        const sum = [...document.querySelectorAll('#push .rows .row .num')].reduce((a, el) => a + num(el.textContent), 0);
        const dough = num(document.querySelector('#push .metric .num').textContent);
        return { sum, dough };
      });
      if (Math.abs(res.sum - res.dough) > 5) fail(`Summenprobe ${p}/${w} g: Zutaten ${res.sum} g, Teig ${res.dough} g`);
      await overflow(`Rezept ${p} ${w} g`);
      await page.click('#push [data-act="breadView"][data-arg="ablauf"]');
      const at = await page.$$eval('#push details.step .at', els => els.map(e => e.textContent));
      const mins = at.map(x => { const [h, m] = x.slice(1).split(':').map(Number); return h * 60 + m; });
      if (mins.length < 6 || mins.some((m, i) => i && m < mins[i - 1])) fail(`Ablauf ${p}/${w} g nicht aufsteigend`);
      await overflow(`Ablauf ${p} ${w} g`);
      checked++;
    }
  }

  // Konfigurator: jeder Grundteig mit jedem Zusatz
  const sumCheck = async (label) => {
    const res = await page.evaluate(() => {
      const num = s => (s.match(/[\d.]+/g) || []).map(Number).reduce((a, b) => a + b, 0);
      const sum = [...document.querySelectorAll('#push .rows .row .num')].reduce((a, el) => a + num(el.textContent), 0);
      const dough = num(document.querySelector('#push .metric .num').textContent);
      return { sum, dough };
    });
    if (Math.abs(res.sum - res.dough) > 5) fail(`Summenprobe ${label}: Zutaten ${res.sum} g, Teig ${res.dough} g`);
  };
  for (const base of ['weiss', 'misch-hell', 'vollkorn', 'roggen']) {
    for (const extra of ['cfgPur', 'cfgNuts', 'cfgSeeds']) {
      await tab('brot');
      await page.click(`#main [data-act="${extra}"]`);
      await page.click(`#main [data-act="cfgBase"][data-arg="${base}"]`);
      await overflow(`Konfigurator ${base} ${extra}`);
      await page.click('#mainbar [data-act="openBread"]');
      await sumCheck(`${base} ${extra}`);
      checked++;
    }
  }
  await tab('brot');
  await page.click('#main [data-act="cfgPur"]');
  await page.click('#main [data-act="cfgBase"][data-arg="weiss"]');
  await page.click('#mainbar [data-act="openBread"]');

  // Starter-Auswahl: zweiter Starter (Roggen) ändert das Rezept
  await tab('starter');
  await page.click('#mainbar [data-act="addStarter"]');
  await page.fill('[data-inp="addName"]', 'Roggi');
  await page.click('[data-act="addType"][data-arg="roggen"]');
  await page.click('[data-act="addNext"]');
  await page.click('[data-act="addOrigin"][data-arg="existing"]');
  await page.click('[data-act="addFinish"]');
  await tab('brot');
  await page.click('#main [data-act="cfgPur"]');
  await page.click('#main [data-act="cfgBase"][data-arg="vollkorn"]');
  const pick = async (name) => { await page.click(`#main [data-act="starterPick"]:has-text("${name}")`); await page.click('#mainbar [data-act="openBread"]'); const txt = await page.textContent('#push'); await back(); return txt; };
  const withTesti = await pick('Testi'), withRoggi = await pick('Roggi');
  if (!withTesti.includes('Testi ist ein Weizenstarter') || !withTesti.includes('Mit Roggi backen')) fail('Kein Hinweis oder Wechselknopf bei Weizenstarter im Roggenrezept');
  if (withRoggi.includes('Roggi ist ein') || !withRoggi.includes('Passt.')) fail('Falscher Hinweis bei passendem Starter');
  if (!withRoggi.includes('Roggi')) fail('Rezept nennt den gewählten Starter nicht');
  await page.click('#main [data-act="starterPick"]:has-text("Testi")');
  await page.click('#main [data-act="cfgBase"][data-arg="weiss"]');
  await page.click('#mainbar [data-act="openBread"]');

  // Termin: Schnellwahl, Optimal, Backmodus
  await page.click('#push [data-act="breadView"][data-arg="termin"]');
  await page.click('#push [data-act="planQuick"] >> nth=1');
  if (!(await page.$('#push [data-act="bakePlan"]'))) fail('Termin aus Schnellwahl ergibt keinen Plan');
  await overflow('Termin');
  await page.click('#push [data-act="optimal"]');
  await page.waitForTimeout(1500);
  if (!(await page.$('#push [data-act="bakePlan"]')) && !(await page.textContent('#push')).includes('passt kein Ablauf')) fail('Optimal liefert nichts');
  await page.click('#push [data-act="bakePlan"]');
  await page.waitForTimeout(200);
  if (!(await page.isVisible('#bake'))) fail('Backmodus öffnet nicht');
  await page.click('#bake [data-act="bakeNext"]');
  await overflow('Backmodus');
  await page.click('#bake [data-act="bakeClose"]');
  await tab('heute');
  if (!(await page.textContent('#main')).includes('Brot läuft')) fail('Heute zeigt das laufende Brot nicht');
  // Eigener Dialog statt confirm: Backen beenden, erst abbrechen, dann bestätigen
  await page.click('#main [data-act="bakeOpen"]');
  await page.click('#bake [data-act="bakeEnd"] >> nth=0');
  await page.click('#dlg [data-i="1"]');
  if (!(await page.isVisible('#bake'))) fail('Abbrechen im Dialog hat trotzdem beendet');
  await page.click('#bake [data-act="bakeEnd"] >> nth=0');
  await page.click('#dlg [data-i="0"]');
  await page.waitForTimeout(200);
  if (await page.isVisible('#bake')) fail('Backen beenden schließt den Backmodus nicht');
  // Rückmeldung: 50 g Mehl nachgegeben, Restwasser nicht genommen
  if (!(await page.$('#push [data-act="resSave"]'))) fail('Nach dem Beenden kommt keine Rückmeldung');
  else {
    await overflow('Rückmeldung');
    for (let i = 0; i < 5; i++) await page.click('#push [data-act="step"][data-arg="res.flour"][data-d="1"]');
    await page.click('#push [data-act="resRest"][data-arg="0"]');
    await page.click('#push [data-act="resSave"]');
    if (!(await page.textContent('#main')).includes('50 g Mehl nachgegeben')) fail('Rückmeldung steht nicht unter Zuletzt gebacken');
    const corr = await page.evaluate(() => JSON.parse(localStorage.getItem('sourboi_v3')).corr.weiss);
    if (!(corr < 0)) fail('Korrektur nach mehr Mehl nicht negativ: ' + corr);
  }
  await tab('heute');
  if ((await page.textContent('#main')).includes('Brot läuft')) fail('Brot läuft nach Beenden noch');

  // Anpassen
  await tab('brot');
  await page.click('#main [data-act="openPreset"] >> nth=0');
  await page.click('#push [data-act="adjust"]');
  for (const v of ['teig', 'extras', 'fein']) { await page.click(`#push [data-act="adjustView"][data-arg="${v}"]`); await overflow('Anpassen ' + v); }

  errors.forEach(e => fail('JS: ' + e));
  console.log(`${checked} Rezepte geprüft, ${fails} Fehler`);
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
