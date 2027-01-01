// Smoke-Test für DoughBoi (ab v16, Reiter: Jetzt, Teige, Gläser, Mehr). Start aus dem Repo-Ordner:
//   python3 -m http.server 8765 &   dann   node tests/smoke.js   (oder ein Teil: node tests/smoke.js c)
// Prüft bei 360 px Breite: keine JS-Fehler, kein Überlauf nach rechts,
// Summenprobe (Zutaten ergeben das Teiggewicht) für alle Schnellwahl-Brote und alle
// Grundteig-Zusatz-Kombinationen mal 500/750/1000 g, Rückmeldung nach dem Backen,
// Ablauf zeitlich aufsteigend, Planung (Wann passt es dir), Starter anlegen und füttern,
// Pizzateige: Mengen, Planung vom Essen her, Kochmodus. Zwei Teige gleichzeitig.
// Kochmodus: Einstieg mittendrin, Mengen je Schritt, Pause anpassen, Timer-Link, alle Schritte bis zum Ende.
const { chromium } = require('playwright');
const URL = process.env.SOURBOI_URL || 'http://localhost:8765/index.html';

const part = process.argv[2];
if (!part) { // ohne Angabe laufen alle Teile gleichzeitig
  const { spawn } = require('child_process');
  Promise.all(['a', 'b', 'c', 'd', 'e', 'f'].map(p => new Promise(ok => spawn(process.execPath, [__filename, p], { stdio: 'inherit' }).on('exit', ok)))).then(c => process.exit(c.some(Boolean) ? 1 : 0));
} else (async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  page.setDefaultTimeout(5000);
  const errors = []; let shortcuts = 0;
  page.on('pageerror', e => errors.push(String(e)));
  page.on('request', r => { if (/^shortcuts:/.test(r.url())) shortcuts++; });
  page.on('console', m => { if (m.type() === 'error' && !/fonts|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  let fails = 0, checked = 0;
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

  // Kochmodus von vorne bis zum letzten Knopf durchtippen, Mengen sammeln
  const walk = async (label) => {
    let sum = 0, main = 0, frame = ''; const titles = [];
    const pos = sel => page.$$eval(sel, e => e.map(x => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join('/'); }).join(' '));
    for (let k = 0; ; k++) {
      if (k > 40) { fail(label + ' endet nicht'); break; }
      const v = await page.evaluate(() => {
        const b = document.querySelector('.ck-title').getBoundingClientRect(), c = document.querySelector('#ck-body').getBoundingClientRect();
        const num = x => parseFloat(x.replace(',', '.')) || 0, q = x => document.querySelector('#bake ' + x);
        return { ok: b.top >= 0 && b.bottom <= c.top + 1 && c.height > 150, phase: document.querySelector('#ck-body').dataset.phase, title: q('.ck-title').textContent, pause: document.querySelector('#ck-body').dataset.phase === 'pause', href: (q('[data-timer]') || {}).href || '',
          g: [...document.querySelectorAll('.ck-items .ck-item')].map(e => [e.querySelector('.ck-name').textContent, num(e.querySelector('.num').textContent)]),
          tasks: [...document.querySelectorAll('.ck-task')].map(e => e.querySelector('.ck-name').firstChild.textContent), taskG: [...document.querySelectorAll('.ck-task [data-g]')].reduce((a, e) => a + Number(e.dataset.g), 0),
          open: document.querySelectorAll('.ck-task:not(.on)').length, note: !!q('.ck-learn p'), prim: q('[data-act="bakeNext"]').textContent };
      });
      const fr = await pos('#bake .ck-top button, #bake .ck-nav button');
      if (frame && fr !== frame) fail(`${label}: Knöpfe wandern bei "${v.title}": ${frame} zu ${fr}`);
      frame = fr;
      titles.push(v.title, ...v.tasks);
      if (!v.ok) fail(`${label}: Titel "${v.title}" liegt außerhalb des Bildes`);
      if (!v.note) fail(`${label}: keine Notiz bei "${v.title}"`);
      if (/undefined|NaN/.test(await page.textContent('#bake'))) fail(`${label}: undefined oder NaN bei "${v.title}"`);
      await overflow(`${label} ${v.title}`);
      if (v.phase === 'ready') { // Uhr steht: Dauer und Endzeit ändern sich zusammen, dann selbst starten
        const box = () => page.$eval('#bake .ck-adj', e => [e.querySelector('b').textContent, (document.querySelector('.ck-result') || {}).textContent]);
        const a = await box(); await page.click('#bake [data-act="pauseAdj"][data-arg="1"]'); let z = await box();
        if (z[0] === a[0]) { await page.click('#bake [data-act="pauseAdj"][data-arg="-1"]'); z = await box(); }
        if (z[0] === a[0] || z[1] === a[1]) fail(`${label}: Dauer oder Endzeit bei "${v.title}" bleibt stehen (${a} auf ${z})`);
        const p0 = await pos('#bake .ck-adj'); await page.click('#bake [data-act="pastAdj"][data-arg="1"]'); const p1 = await pos('#bake .ck-adj');
        if (p0 !== p1) fail(`${label}: Regler springen bei "${v.title}": ${p0} zu ${p1}`);
        await page.click('#bake [data-act="pastAdj"][data-arg="-1"]');
        if (v.prim !== 'Zeit starten') fail(`${label}: kein Startknopf bei "${v.title}"`);
        await page.click('#bake [data-act="bakeNext"]');
        if (!(await page.evaluate(() => document.querySelector('.ck-title').getBoundingClientRect().bottom <= document.querySelector('#ck-body').getBoundingClientRect().top + 1))) fail(`${label}: Titel nach dem Start nicht im Bild`);
        await page.click('#bake [data-act="adjToggle"]');
        if ((await box())[0] !== z[0]) fail(`${label}: Dauer springt beim Start (${z[0]} auf ${(await box())[0]})`);
        continue;
      }
      if (/ist fertig$/.test(v.prim)) { if (!v.pause) main++; break; }
      if (!v.pause) { main++; sum += (/^Starter füttern/.test(v.title) ? v.g.slice(3) : v.g).filter(([n]) => !/^(Der ganze Sauerteig|Quellstück)/.test(n)).reduce((a, [, g]) => a + g, 0); }
      else if (v.open === v.tasks.length) {
        sum += v.taskG;
        if (v.href && !/^shortcuts:\/\/run-shortcut\?name=Timer&input=text&text=\d+$/.test(v.href)) fail(`${label}: Timer-Link falsch: ${v.href}`);
        if (!v.href) fail(`${label}: Pause "${v.title}" ohne Timer`);
        if (!(await page.$('#bake .ck-adj'))) await page.click('#bake [data-act="adjToggle"]');
        const gap = () => page.textContent('#bake .ck-adj b'), g0 = await gap();
        await page.click('#bake [data-act="pauseAdj"][data-arg="1"]');
        if (await gap() === g0) await page.click('#bake [data-act="pauseAdj"][data-arg="-1"]');
        if (await gap() === g0) fail(`${label}: Pause "${v.title}" lässt sich nicht ändern (${g0})`);
      }
      const before = v.open;
      await page.click('#bake [data-act="bakeNext"]');
      if (v.pause && before) { const o = await page.$$eval('.ck-task:not(.on)', e => e.length); if (o !== before - 1) fail(`${label}: Haken in "${v.title}" wirkt nicht`); }
    }
    return { sum, main, titles };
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
  await page.click('#main [data-act="goFeed"]');
  await page.click('#push [data-act="toFridge"]');
  await back();
  if (!(await page.textContent('#main')).includes('Ruht im Kühlschrank')) fail('In den Kühlschrank wirkt nicht');
  await page.click('#main [data-act="feedOut"]');
  await overflow('Heute');

  if (part === 'a') {
  for (const t of ['starter', 'heute', 'brot', 'problem']) {
    await tab(t);
    await overflow('Reiter ' + t);
  }
  if (!(await page.textContent('#main')).includes('Schimmel')) fail('Reiter Mehr zeigt den Schimmel-Hinweis nicht');
  for (const p of ['timer', 'windows', 'discard', 'about']) {
    await tab('problem');
    await page.click(`[data-act="push"][data-arg="${p}"]`);
    await overflow('Mehr ' + p);
    await back();
  }

  await tab('brot');
  var presets = await page.$$eval('#main [data-act="openPreset"]', els => els.map(e => e.dataset.arg));
  if (presets.length < 7) fail('zu wenige Vorlagen: ' + presets.length);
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
      if (mins.length < 4 || mins.some((m, i) => i && m < mins[i - 1])) fail(`Ablauf ${p}/${w} g nicht aufsteigend`);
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
  const cfg = async (extra, base) => {
    for (const [act, on] of [['nuts', extra === 'cfgNuts'], ['seeds', extra === 'cfgSeeds']])
      if ((await page.$(`#push .toggle.on[data-act="${act}"]`) !== null) !== on) await page.click(`#push .toggle[data-act="${act}"]`);
    await page.evaluate(() => document.querySelectorAll('#push details.more').forEach(d => { d.open = true; }));
    await page.click(`#push [data-act="cfgBase"][data-arg="${base}"]`);
  };
  for (const base of ['weiss', 'misch-hell', 'vollkorn', 'roggen']) {
    for (const extra of ['cfgPur', 'cfgNuts', 'cfgSeeds']) {
      await tab('brot');
      await page.click('#main [data-arg="config"]');
      await cfg(extra, base);
      await overflow(`Konfigurator ${base} ${extra}`);
      await page.click('#push [data-act="openBread"]');
      await sumCheck(`${base} ${extra}`);
      checked++;
    }
  }
  await tab('brot');
  await page.click('#main [data-arg="config"]');
  await cfg('cfgPur', 'weiss');
  await page.click('#push [data-act="openBread"]');

  // Starter-Auswahl: zweiter Starter (Roggen) ändert das Rezept
  await tab('starter');
  await page.click('#mainbar [data-act="addStarter"]');
  await page.fill('[data-inp="addName"]', 'Roggi');
  await page.click('[data-act="addType"][data-arg="roggen"]');
  await page.click('[data-act="addNext"]');
  await page.click('[data-act="addOrigin"][data-arg="existing"]');
  await page.click('[data-act="addFinish"]');
  await tab('brot');
  await page.click('#main [data-arg="config"]');
  await cfg('cfgPur', 'vollkorn');
  await page.click('#push [data-act="openBread"]');
  const pick = async (name) => {
    await page.evaluate(() => document.querySelectorAll('#push details.more').forEach(d => { d.open = true; }));
    await page.click(`#push [data-act="starterPick"]:has-text("${name}")`);
    return page.textContent('#push');
  };
  const withTesti = await pick('Testi'), withRoggi = await pick('Roggi');
  if (!withTesti.includes('Testi ist ein Weizenstarter') || !withTesti.includes('Mit Roggi backen')) fail('Kein Hinweis oder Wechselknopf bei Weizenstarter im Roggenrezept');
  if (withRoggi.includes('Roggi ist ein') || !withRoggi.includes('Passt.')) fail('Falscher Hinweis bei passendem Starter');
  if (!withRoggi.includes('Roggi')) fail('Rezept nennt den gewählten Starter nicht');
  await pick('Testi');
  await tab('brot');
  await page.click('#main [data-act="openPreset"][data-arg="weiss"]');
  await page.evaluate(() => document.querySelectorAll('#push details.more').forEach(d => { d.open = true; }));
  await page.click('#push [data-act="starterPick"]:has-text("Testi")');

  }
  // Wann passt es dir: Jetzt, Später, Feste Zeit, freie Tage. Uhr steht für den Test auf festen Zeiten.
  const setBread = (base) => page.evaluate(base => { const st = JSON.parse(localStorage.getItem('sourboi_v3')); st.bake = null; st.parked = []; st.bread = { ...st.bread, base, nuts: false, seeds: false, presetId: null }; st.dayTypes = {}; localStorage.setItem('sourboi_v3', JSON.stringify(st)); }, base);
  const toWhen = async (pick) => {
    await page.reload(); await tab('brot');
    await page.click('#main [data-arg="config"]'); await page.click('#push [data-act="openBread"]'); await page.click('#push [data-act="bakeNow"]');
    if (pick) await page.click(`#push [data-act="startPick"][data-arg="${pick}"]`);
    await page.click('#push [data-act="toWhen"]');
  };
  const doneText = () => page.textContent('#push .opt.active .opt-top b');
  if (part === 'e') {
  // Baukasten: Mischungen, Zusätze und Form frei kombiniert, Zutaten ergeben den Teig
  const mixes = ['dh100', 'dh70,rv30', 'dv100', 'wh40,dm40,rh20', 'dh50,rh50', 'rh100', 'rv90,dh10', 'wh50,dh50', 'dm40,rv30,rh30'];
  for (const m of mixes) for (const form of ['', '|kasten', '|topf']) for (const [nuts, seeds] of [[false, false], [true, false], [false, true], [true, true]]) {
    await page.evaluate(([b, nuts, seeds]) => { const s = JSON.parse(localStorage.sourboi_v3); s.bread = { ...s.bread, base: b, nuts, seeds, seedKinds: ['leinsamen', 'sesam'], presetId: null }; localStorage.sourboi_v3 = JSON.stringify(s); }, ['mix:' + m + form, nuts, seeds]);
    await page.reload(); await tab('brot'); await page.click('#main [data-arg="config"]'); await page.click('#push [data-act="openBread"]');
    const name = `Baukasten ${m}${form} ${nuts ? 'Nuss ' : ''}${seeds ? 'Saat' : ''}`, t = await page.textContent('#push');
    if (/undefined|NaN|-\d+ g/.test(t)) fail(name + ': undefined, NaN oder negative Menge');
    const [sum, dough] = await page.evaluate(() => { const num = x => [...x.matchAll(/([\d.,]+) g/g)].reduce((a, y) => a + parseFloat(y[1].replace(',', '.')), 0); return [[...document.querySelectorAll('#push .rows .num')].reduce((a, e) => a + num(e.textContent), 0), num(document.querySelector('#push .metric .num').textContent)]; });
    if (Math.abs(sum - dough) > 4) fail(`${name}: Zutaten ${sum} g, Teig ${dough} g`);
    checked++;
    if (!form && nuts === seeds) { await page.click('#push [data-arg="ablauf"]'); if (/undefined|NaN/.test(await page.textContent('#push'))) fail(name + ': Ablauf mit undefined'); await overflow(name); }
  }
  // Bedienen: Mehl dazunehmen, Regler, entfernen, speichern
  await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3); s.bread = { ...s.bread, base: 'weiss', nuts: false, seeds: false, presetId: null }; localStorage.sourboi_v3 = JSON.stringify(s); }); await page.reload(); await tab('brot'); await page.click('#main [data-arg="config"]');
  await page.click('#push details.more summary'); await page.click('#push [data-act="mixAdd"][data-arg="dh"]');
  const total = () => page.$$eval('#push [data-mix]', e => e.reduce((a, x) => a + parseInt(x.textContent), 0));
  if (await total() !== 100) fail('Baukasten: Mehle ergeben nicht 100 %');
  await page.$eval('#push input[data-k="dh"]', e => { e.value = 85; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
  if (await total() !== 100) fail('Baukasten: nach dem Regler nicht 100 %');
  await overflow('Baukasten');
  while (await page.$('#push [data-act="mixDel"]:not([data-arg="dh"])')) await page.click('#push [data-act="mixDel"]:not([data-arg="dh"])');
  await page.click('#push [data-act="nuts"]');
  if (!(await page.textContent('#push .pagehead')).includes('Dinkel-Walnussbrot')) fail('Baukasten heißt ' + await page.textContent('#push .pagehead'));
  }
  if (part === 'b') {
  for (const [wann, iso] of [['Mittwoch 17 Uhr', '2027-01-13T17:00:00'], ['Samstag 9 Uhr', '2027-01-16T09:00:00'], ['Mittwoch 23 Uhr', '2027-01-13T23:00:00']]) {
    await page.clock.setFixedTime(new Date(iso));
    for (const base of ['weiss', 'misch-hell', 'vollkorn', 'roggen']) {
      for (const pick of ['new', 'ripe']) {
        const label = `Wann ${wann} ${base} ${pick}`;
        await setBread(base); await toWhen(pick);
        const n = (await page.$$('#push .opt.plan')).length;
        if (n < 1 || n > 3) fail(`${label}: ${n} Vorschläge`);
        await overflow(label);
        const soll = await doneText(), blocks = await page.$$eval('#push .block', e => e.map(x => x.textContent));
        const missText = await page.textContent('#push .opt.active .opt-text');
        if (/Alles in/.test(missText) !== !(await page.$('#push .block.miss'))) fail(`${label}: Text und Blöcke widersprechen sich`);
        if (!blocks.length) fail(`${label}: keine Blöcke`);
        await page.click('#push [data-act="whenGo"]');
        await page.click('#bake [data-act="bakeView"][data-arg="uebersicht"]');
        const ist = await page.textContent('#bake [data-last]');
        if (ist !== soll) fail(`${label}: Vorschlag ${soll}, Kochmodus ${ist}`);
        await page.click('#bake [data-act="bakeClose"]');
      }
    }
  }
  // Freier Tag gibt am Arbeitstag mehr Luft
  await page.clock.setFixedTime(new Date('2027-01-13T09:00:00'));
  await setBread('weiss'); await toWhen('ripe');
  const missOf = () => page.$$eval('#push .block.miss', e => e.length);
  const m0 = await missOf();
  await page.click('#push [data-act="dayType"][data-v="frei"] >> nth=0');
  if (!(m0 > 0 && await missOf() < m0)) fail(`Freier Tag ändert nichts (${m0} auf ${await missOf()})`);
  // Feste Zeit trifft das Ziel, wenn noch genug Zeit ist
  await setBread('weiss'); await toWhen('new');
  await page.click('#push [data-act="whenMode"][data-arg="ziel"]');
  await page.fill('[data-inp="whenTarget"]', '2027-01-16T09:00');
  await page.dispatchEvent('[data-inp="whenTarget"]', 'change');
  if (!(await doneText()).endsWith('09:00')) fail('Feste Zeit trifft das Ziel nicht: ' + await doneText());
  await overflow('Feste Zeit');
  await page.click('#push [data-act="whenMode"][data-arg="spaeter"]');
  await overflow('Später');
  await page.clock.setFixedTime(new Date());
  await setBread('weiss'); await page.reload();

  }
  if (part === 'd') {
  // Einstieg mittendrin: Starter ist reif
  await tab('brot');
  await page.click('#main [data-act="openPreset"][data-arg="weiss"]');
  await page.click('#push [data-act="bakeNow"]');
  await page.click('#push [data-act="startPick"][data-arg="ripe"]');
  await overflow('Einstieg');
  await page.click('#push [data-act="toWhen"]');
  await page.click('#push [data-act="whenGo"]');
  await page.waitForTimeout(100);
  if (!(await page.textContent('#bake .ck-title')).includes('Teig mischen')) fail('Einstieg mit reifem Starter landet nicht beim Teig');
  // Haken bleibt, Rest kommt in den Kühlschrank
  for (const el of await page.$$eval('#bake .ck-item', e => e.map(x => x.dataset.arg))) await page.click(`#bake [data-act="bakeCheck"][data-arg="${el}"]`);
  await page.click('#bake [data-act="bakeNext"]');
  if (!(await page.textContent('#bake')).includes('Teig ruht ohne Salz')) fail('Nach dem Mischen kommt keine Pause');
  // Eine Stunde liegen lassen: nichts läuft. Erst der eigene Start zählt.
  await page.clock.setFixedTime(new Date(Date.now() + 3600000)); await page.reload(); await page.click('#main [data-act="bakeOpen"]');
  if (!(await page.textContent('#bake')).includes('Die Zeit läuft noch nicht')) fail('Die Zeit ist von allein losgelaufen');
  if (await page.isDisabled('#bake [data-act="bakePrev"]')) fail('Zurück ist gesperrt, solange die Zeit steht');
  await page.click('#bake a[data-act="timeStart"]'); await page.waitForTimeout(300);
  if (!shortcuts) fail('Zeit und iPhone-Timer starten ruft den Kurzbefehl nicht auf');
  if (!/^(59:5\d|1:00:00)$/.test(await page.textContent('#bake [data-to]'))) fail('Nach dem Start fehlt Zeit: ' + await page.textContent('#bake [data-to]'));
  await page.clock.setFixedTime(new Date());
  const fridge = await page.evaluate(() => JSON.parse(localStorage.getItem('sourboi_v3')).starters[0].storageMode);
  if (fridge !== 'kuehlschrank') fail('Rest im Glas wurde nicht in den Kühlschrank gestellt');
  await page.click('#bake [data-act="bakeClose"]');
  // Alle Teige komplett durchspielen: Mengen je Schritt, Lage des Titels, Pause anpassen, Timer
  for (const base of ['weiss', 'misch-hell', 'vollkorn', 'roggen', 'mix:dh100', 'mix:dh70,rv30|kasten', 'mix:dh50,rh50|topf']) {
    for (const extra of base.startsWith('mix') ? [{ nuts: true, seeds: true }] : [{}, { nuts: true }, { seeds: true }]) {
      const label = `Kochmodus ${base} ${Object.keys(extra)}`;
      const dough = await page.evaluate(([base, extra]) => {
        const st = JSON.parse(localStorage.getItem('sourboi_v3'));
        st.bake = null; st.parked = []; st.bread = { ...st.bread, base, nuts: false, seeds: false, presetId: null, weight: 750, ...extra };
        localStorage.setItem('sourboi_v3', JSON.stringify(st));
        return st.bread.weight / (1 - st.bread.loss / 100);
      }, [base, extra]);
      await page.reload();
      await tab('brot');
      await page.click('#main [data-arg="config"]');
      await page.click('#push [data-act="openBread"]');
      await page.click('#push [data-act="bakeNow"]');
      await page.click('#push [data-act="startPick"][data-arg="new"]');
      await page.click('#push [data-act="toWhen"]');
      await page.click('#push [data-act="whenGo"]');
      const n = await walk(label);
      if (Math.abs(n.sum - dough) > 6) fail(`${label}: Mengen in den Schritten ${n.sum.toFixed(0)} g, Teig ${dough.toFixed(0)} g`);
      if (n.main > 5) fail(`${label}: ${n.main} Hauptschritte, das ist wieder zu kleinteilig`);
      if (!n.titles.some(t => /Ofen einschalten/.test(t))) fail(`${label}: Ofen fehlt in der Pause`);
      checked++;
    }
  }
  }
  if (part === 'c') {
  // Pizza: Mengen, Planung, Kochmodus
  await page.clock.setFixedTime(new Date('2027-01-13T17:00:00'));
  const pzOpen = async (kind) => { await page.reload(); await tab('brot'); await page.click(`#main [data-act="openPizza"][data-arg="${kind}"]`); };
  const SOLL = { poolish: 5 * 250, sauer: 2 * 250, blech: 400 * (1 + 0.65 + 0.02 + 0.025 + 0.007) };
  for (const kind of ['poolish', 'sauer', 'blech']) {
    const sumOf = () => page.$$eval('#push .rows', e => e.filter(x => !/Starter füttern/.test(x.previousElementSibling.textContent)).flatMap(x => [...x.querySelectorAll('.num')]).reduce((a, y) => a + parseFloat(y.textContent.replace(',', '.')), 0));
    await setBread('weiss'); await pzOpen(kind);
    await overflow('Pizza ' + kind);
    const sum = await sumOf();
    if (Math.abs(sum - SOLL[kind]) > 5) fail(`Pizza ${kind}: Zutaten ${sum.toFixed(0)} g, erwartet ${SOLL[kind]} g`);
    await page.click('#push [data-act="pzWhen"]');
    await overflow('Pizza Planung ' + kind);
    const entries = await page.$$eval('#push [data-act="pzEntry"]', e => e.map(x => x.dataset.arg));
    for (const en of entries) {
      for (const eat of ['2027-01-13T19:30', '2027-01-14T18:30', '2027-01-16T18:30']) {
        const label = `Pizza ${kind} ${en} ${eat}`;
        await setBread('weiss'); await pzOpen(kind);
        await page.click('#push [data-act="pzWhen"]');
        await page.click(`#push [data-act="pzEntry"][data-arg="${en}"]`);
        await page.fill('[data-inp="pzEat"]', eat); await page.dispatchEvent('[data-inp="pzEat"]', 'change');
        await overflow(label);
        if (!(await page.$('#push [data-act="pzGo"]'))) {
          if (!(await page.textContent('#push')).includes('Frühestens')) fail(label + ': kein Plan und kein Hinweis');
          await page.click('#push .btn.ghost[data-act="pzEat"]');
          if (!(await page.$('#push [data-act="pzGo"]'))) { fail(label + ': frühester Termin geht auch nicht'); continue; }
        } else {
          await page.click('#push [data-act="pzGo"]');
          await page.click('#bake [data-act="bakeView"][data-arg="uebersicht"]');
          const last = await page.textContent('#bake [data-last]');
          const min = t => Number(t.slice(-5, -3)) * 60 + Number(t.slice(-2)), diff = Math.abs(min(last) - min(eat));
          if (kind === 'blech' ? diff > 21 : diff > 16) fail(`${label}: Essen laut Kochmodus ${last}`);
          await page.click('#bake [data-act="bakeClose"]');
        }
      }
    }
    // Pizzazeit: der früheste Vorschlag liegt immer im eingestellten Fenster
    for (const [now, a, b] of [['2027-01-13T21:30:00', '17:00', '19:00'], ['2027-01-13T06:00:00', '17:00', '19:00'], ['2027-01-13T16:00:00', '17:00', '19:00'], ['2027-01-13T22:00:00', '12:00', '13:00']]) {
      await page.clock.setFixedTime(new Date(now)); await setBread('weiss');
      await page.evaluate(([a, b]) => { const s = JSON.parse(localStorage.sourboi_v3); s.pizzaWin = [{ start: a, end: b }]; localStorage.sourboi_v3 = JSON.stringify(s); }, [a, b]);
      await pzOpen(kind); await page.click('#push [data-act="pzWhen"]'); await page.click('#push [data-act="pzEntry"][data-arg="new"]');
      for (const t of (await page.$$eval('#push .chip[data-act="pzEat"]', e => e.map(x => x.dataset.arg.slice(-5)))).concat((await page.inputValue('[data-inp="pzEat"]')).slice(-5))) if (t < a || t > b) fail(`Pizza ${kind}: Vorschlag ${t} liegt nicht zwischen ${a} und ${b}`);
      await page.click('#push .chip[data-act="pzEat"]');
      if (!(await page.$('#push [data-act="pzGo"]'))) fail(`Pizza ${kind} ${now}: frühester Vorschlag ohne Plan`);
    }
    await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3); delete s.pizzaWin; localStorage.sourboi_v3 = JSON.stringify(s); });
    await page.clock.setFixedTime(new Date('2027-01-13T17:00:00'));
    // Komplett durchspielen
    await setBread('weiss'); await pzOpen(kind);
    await page.click('#push [data-act="pzWhen"]');
    await page.click('#push [data-act="pzEntry"][data-arg="new"]');
    await page.fill('[data-inp="pzEat"]', '2027-01-15T18:30'); await page.dispatchEvent('[data-inp="pzEat"]', 'change');
    await page.click('#push [data-act="pzGo"]');
    const n = await walk('Pizza ' + kind);
    if (Math.abs(n.sum - SOLL[kind]) > 5) fail(`Pizza ${kind}: Mengen im Kochmodus ${n.sum.toFixed(0)} g`);
    if (n.main > 4) fail(`Pizza ${kind}: ${n.main} Hauptschritte`);
    await page.click('#bake [data-act="bakeNext"]');
    // Rückmeldung: eine Handvoll Mehl senkt das Wasser fürs nächste Mal um wenige Punkte
    await overflow('Rückmeldung Pizza ' + kind);
    await page.click('#push [data-act="resHand"]'); await page.click('#push [data-act="resSave"]');
    const adj = await page.evaluate(k => { const s = JSON.parse(localStorage.sourboi_v3), a = s.pizza.adj[k + '_' + s.pizza.flour]; s.pizza.adj = {}; localStorage.sourboi_v3 = JSON.stringify(s); return a; }, kind);
    if (!(adj < 0 && adj >= -6)) fail(`Pizza ${kind}: Wasser-Anpassung ${adj} nach einer Handvoll Mehl`);
    await tab('heute');
    if (!(await page.textContent('#main')).includes('Kein Teig unterwegs')) fail(`Pizza ${kind} läuft nach dem Ende noch`);
    checked++;
  }
  // Essenszeit bleibt, wenn der Poolish später dran ist: der Kühlschrank gleicht aus
  await setBread('weiss'); await pzOpen('poolish');
  await page.click('#push [data-act="pzWhen"]');
  await page.fill('[data-inp="pzEat"]', '2027-01-16T18:30'); await page.dispatchEvent('[data-inp="pzEat"]', 'change');
  await page.click('#push [data-act="pzGo"]');
  await page.click('#bake [data-act="bakeNext"]'); await page.click('#bake [data-act="bakeNext"]');
  await page.clock.setFixedTime(new Date('2027-01-14T18:00:00')); await page.reload();
  await page.click('#main [data-act="bakeOpen"]');
  for (let k = 0; k < 3; k++) await page.click('#bake [data-act="bakeNext"]');
  await page.click('#bake [data-act="bakeView"][data-arg="uebersicht"]');
  if (!/18:[1-4]\d$/.test(await page.textContent('#bake [data-last]'))) fail('Essenszeit verschiebt sich: ' + await page.textContent('#bake [data-last]'));
  // Verschieben: in jeder Phase auf morgen legen, Uhrzeit stimmt, danach normal zu Ende
  const st8 = f => page.evaluate(f);
  for (const kind of ['weiss', 'vollkorn', 'poolish', 'sauer', 'blech']) for (let stop = 0; stop < 9; stop++) {
    await page.clock.setFixedTime(new Date('2027-01-13T17:00:00')); await setBread(kind === 'vollkorn' ? kind : 'weiss');
    if (['weiss', 'vollkorn'].includes(kind)) { await toWhen('new'); await page.click('#push [data-act="whenGo"]'); }
    else { await pzOpen(kind); await page.click('#push [data-act="pzWhen"]'); await page.click('#push [data-act="pzEntry"][data-arg="new"]'); await page.click('#push .chip[data-act="pzEat"]'); await page.click('#push [data-act="pzGo"]'); }
    // stop: 0 Handgriff 1, 1 Zeit steht, 2 läuft, dann Schritt 2 und 3
    for (let k = 0; k < 40; k++) {
      const [i, ph] = await st8(() => { const b = JSON.parse(localStorage.sourboi_v3).bake; return [b.i, b.phase]; });
      if (i * 3 + ['do', 'ready', 'pause'].indexOf(ph) >= stop) break;
      await page.click('#bake [data-act="bakeNext"]');
    }
    const label = `Verschieben ${kind} ${stop}`, btn = await page.$('#bake [data-act="shift"]');
    if (!btn) { if (!(kind === 'blech' && stop > 6)) fail(label + ': kein Knopf'); continue; }
    await btn.click(); await overflow(label);
    const want = Number(await page.getAttribute('#push .chip.active[data-act="shiftAt"]', 'data-arg'));
    if (/undefined|NaN/.test(await page.textContent('#push'))) fail(label + ': undefined auf der Seite');
    await page.click('#push [data-act="shiftGo"]');
    if (stop === 0) { if (!(await page.textContent('#bake .ck-kicker')).includes('Geplant')) fail(label + ': nicht als geplant markiert'); continue; }
    if (!(await page.$('#bake .ck-adj'))) await page.click('#bake [data-act="adjToggle"]');
    const res = await page.textContent('#bake .ck-result'), hm = new Date(want), pad = n => String(n).padStart(2, '0');
    if (!res.includes(`morgen ${pad(hm.getHours())}:${pad(hm.getMinutes())}`)) fail(`${label}: gewählt ${hm}, Kochmodus sagt ${res}`);
    if (/undefined|NaN/.test(await page.textContent('#bake'))) fail(label + ': undefined im Kochmodus');
    await overflow(label + ' danach');
    for (let k = 0; k < 40 && await page.isVisible('#bake'); k++) await page.click('#bake [data-act="bakeNext"]');
    if (await page.isVisible('#bake')) fail(label + ': endet nicht');
  }
  // Poolish-Teig wieder herstellen, damit gleich zwei verschiedene laufen
  await page.clock.setFixedTime(new Date('2027-01-14T18:00:00')); await setBread('weiss'); await pzOpen('poolish'); await page.click('#push [data-act="pzWhen"]'); await page.click('#push [data-act="pzGo"]');
  // Zweiter Teig daneben: beide auf "Jetzt", beide öffnen
  await page.click('#bake [data-act="bakeClose"]');
  await tab('brot'); await page.click('#main [data-act="openPreset"] >> nth=0'); await page.click('#push [data-act="bakeNow"]');
  await page.click('#push [data-act="startPick"][data-arg="new"]'); await page.click('#push [data-act="toWhen"]'); await page.click('#push [data-act="whenGo"]');
  await page.click('#bake [data-act="bakeClose"]');
  const cards = await page.$$eval('#main .now [data-act="bakeOpen"]', e => e.map(x => x.dataset.arg));
  if (cards.length !== 2) fail(`Zwei Teige laufen, "Jetzt" zeigt ${cards.length}`);
  const names = [];
  for (const id of cards) { await page.click(`#main [data-act="bakeOpen"][data-arg="${id}"]`); names.push(await page.textContent('#bake .ck-sub')); await overflow('zwei Teige'); await page.click('#bake [data-act="bakeClose"]'); }
  if (names[0] === names[1]) fail('Beide Karten öffnen denselben Teig: ' + names);
  }
  if (part === 'd') {
  await setBread('weiss'); await toWhen('new'); await page.click('#push [data-act="whenGo"]');
  await page.click('#bake [data-act="bakeView"][data-arg="uebersicht"]');
  await overflow('Übersicht');
  await page.click('#bake [data-act="bakeJump"][data-arg="2"]');
  if (!(await page.textContent('#bake .pill')).includes('Schritt 3')) fail('Sprung in der Übersicht wirkt nicht');
  await page.click('#bake [data-act="bakeView"][data-arg="uebersicht"]');
  await page.click('#bake [data-act="bakeClose"]');
  // Laufendes Brot aus v12 (ohne Schritt) wird übernommen
  await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem('sourboi_v3'));
    st.bread = { ...st.bread, base: 'weiss', nuts: false, seeds: false };
    st.bake = { name: 'Weißbrot, 750 g', bread: st.bread, startMs: Date.now() - 3600000, d: { peak: 8, bulk: 6, proof: 12 }, timerEnd: null };
    localStorage.setItem('sourboi_v3', JSON.stringify(st));
  });
  await page.reload();
  if (!(await page.textContent('#main')).includes('Weißbrot, 750 g')) fail('Laufendes Brot aus v12 fehlt');
  // Eigener Dialog statt confirm: Backen beenden, erst abbrechen, dann bestätigen
  await page.click('#main [data-act="bakeOpen"]');
  await page.click('#bake [data-act="bakeView"][data-arg="uebersicht"]');
  await page.click('#bake [data-act="bakeEnd"] >> nth=0');
  await page.click('#dlg [data-i="2"]');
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
  if (!(await page.textContent('#main')).includes('Kein Teig unterwegs')) fail('Brot läuft nach Beenden noch');
  // Nachtragen: Eintrag wieder öffnen, Lob und Notiz dazu, Korrektur bleibt gleich und wächst nicht weiter
  const LS = f => page.evaluate(f), c0 = await LS(() => JSON.parse(localStorage.sourboi_v3).corr.weiss);
  await tab('brot'); await page.click('#main [data-act="logOpen"] >> nth=0');
  await page.click('#push [data-act="resGood"][data-arg="Kruste"]'); await page.fill('[data-inp="resNote"]', 'länger <b>gebacken'); await page.click('#push [data-act="resBad"] >> nth=0');
  await overflow('Rückmeldung nachtragen'); await page.click('#push [data-act="resSave"]');
  if (!/Gut: Kruste.*länger <b>gebacken/s.test(await page.textContent('#main'))) fail('Nachgetragene Rückmeldung fehlt');
  if (await LS(() => JSON.parse(localStorage.sourboi_v3).corr.weiss) !== c0) fail('Nachtragen verschiebt die Wasser-Korrektur');
  await page.click('#main [data-act="openPreset"][data-arg="weiss"]');
  if (!(await page.textContent('#push')).includes('Letztes Mal')) fail('Rezept zeigt die letzte Rückmeldung nicht');
  await page.click('#push [data-act="back"]');
  // Abbrechen von "Jetzt" aus: weg, nicht im Verlauf, und Rückgängig holt ihn zurück
  await setBread('weiss'); await toWhen('new'); await page.click('#push [data-act="whenGo"]'); await page.click('#bake [data-act="bakeClose"]');
  const l0 = await LS(() => JSON.parse(localStorage.sourboi_v3).bakeLog.length);
  await page.click('#main [data-act="bakeEnd"]'); await page.click('#dlg [data-i="1"]'); await page.waitForTimeout(150);
  if (!(await page.textContent('#main')).includes('Kein Teig unterwegs')) fail('Abgebrochener Teig läuft noch');
  if (await LS(() => JSON.parse(localStorage.sourboi_v3).bakeLog.length) !== l0) fail('Abgebrochener Teig steht im Verlauf');
  await page.click('#toast-undo');
  if (!(await page.$('#main [data-act="bakeOpen"]'))) fail('Rückgängig holt den Teig nicht zurück');

  // Kopfzeile mit Zurück bleibt beim Scrollen stehen
  await setBread('weiss'); await page.reload(); await tab('brot'); await page.click('#main [data-act="openPreset"]');
  if ((await page.evaluate(() => { const p = document.querySelector('#push'); p.scrollTop = 400; const h = p.querySelector('.pagehead').getBoundingClientRect(), s = p.querySelector('.seg-sticky').getBoundingClientRect(); return p.scrollTop > 50 && Math.round(h.top) === 0 && Math.abs(s.top - h.bottom) < 2; })) !== true) fail('Kopfzeile bleibt beim Scrollen nicht stehen');
  await page.click('#push [data-act="back"]');
  // Starter richtet sich nach dem Rezept, auch wenn zuletzt ein anderer gewählt war
  await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3), x = s.starters.find(y => y.starterActive); s.starters.push({ ...x, id: 'rog1', name: 'Rogger', type: 'roggen' }); x.type = 'weizen'; s.activeStarterId = 'rog1'; s.bread.starterId = 'rog1'; s.pizza.starterId = 'rog1'; localStorage.sourboi_v3 = JSON.stringify(s); });
  await page.reload(); await tab('brot');
  for (const [act, arg, rye] of [['openPreset', 'weiss', 0], ['openPreset', 'vollkorn', 1], ['openPreset', 'roggen', 1], ['openPreset', 'misch-hell', 0], ['openPizza', 'sauer', 0]]) {
    await page.click(`#main [data-act="${act}"][data-arg="${arg}"]`);
    const on = await page.textContent(`#push .chip.active[data-act="${act === 'openPizza' ? 'pzStarter' : 'starterPick'}"]`);
    if (on.includes('Rogger') !== !!rye) fail(`${arg} wählt den Starter ${on}`);
    await page.click('#push [data-act="back"]');
  }
  await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3); s.starters = s.starters.filter(x => x.id !== 'rog1'); localStorage.sourboi_v3 = JSON.stringify(s); }); await page.reload();
  // Zeichnungen wachsen mit: Teiglinge auf dem Blech, Brot im Rezept
  await tab('brot'); await page.click('#main [data-act="openPizza"][data-arg="poolish"]');
  const nArt = () => page.$$eval('#push .hero-art svg g', e => e.length), n1 = await nArt();
  await page.click('#push [data-act="step"][data-arg="pz.balls"][data-d="1"]'); if (await nArt() !== n1 + 1) fail(`Teiglinge: ${n1} zu ${await nArt()}`);
  await page.click('#push [data-act="step"][data-arg="pz.balls"][data-d="-1"]'); await tab('brot');
  // Glas-Verlauf bearbeiten: Uhrzeit ändern, Kühlschrank, löschen, rückgängig, nachtragen
  const ST = f => page.evaluate(() => JSON.parse(localStorage.sourboi_v3).starters.find(y => y.id === 'edt1')).then(f);
  await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3), h = n => new Date(Date.now() - n * 3600000).toISOString(); s.keepLog = s.bakeLog; s.keepSt = s.starters; s.starters = [{ ...s.starters[0], id: 'edt1', name: 'Edda', starterActive: true, storageMode: 'kuehlschrank', lastFeed: h(1), fridgeSince: h(0.5), feedHistory: [{ time: h(48) }, { time: h(24) }, { time: h(1) }],
    log: [{ t: h(48), k: 'feed', where: 'raum' }, { t: h(24), k: 'feed', where: 'raum' }, { t: h(17), k: 'peak' }, { t: h(14), k: 'fridge' }, { t: h(1), k: 'feed', where: 'raus' }, { t: h(0.5), k: 'fridge' }] }]; localStorage.sourboi_v3 = JSON.stringify(s); });
  await page.reload(); await tab('problem'); await page.click('#main [data-arg="log"]'); await overflow('Logbuch'); await page.click('#push [data-act="logView"][data-arg="glas"]'); await overflow('Logbuch Gläser');
  const e0 = await ST(s => s);
  await page.click('#push [data-act="roundOpen"] >> nth=0'); await overflow('Eintrag ändern'); await page.click('#push [data-act="roundDelete"]');
  if (!(await ST(s => s.log.length === 4 && s.feedHistory.length === 2 && s.storageMode === 'kuehlschrank' && s.lastFeed === e0.log[1].t))) fail('Glas: Löschen stellt den Stand davor nicht her ' + JSON.stringify(await ST(s => s)));
  await page.click('#toast-undo'); if (await ST(s => JSON.stringify(s.log)) !== JSON.stringify(e0.log)) fail('Glas: Rückgängig nach Löschen');
  await page.click('#push [data-act="roundOpen"] >> nth=0'); await page.click('#push [data-act="roundClear"][data-arg="fridge"]'); await page.click('#push [data-act="roundSave"]');
  if (!(await ST(s => s.storageMode === 'raum' && s.log.length === 5 && s.lastFeed === e0.lastFeed))) fail('Glas: Kühlschrank entfernen');
  await page.click('#push [data-act="roundOpen"] >> nth=1'); const f0 = await page.inputValue('#push [data-k="feed"]');
  await page.fill('#push [data-k="peak"]', f0.replace(/^\d{4}/, '2020')); await page.dispatchEvent('#push [data-k="peak"]', 'change'); await page.click('#push [data-act="roundSave"]');
  if (!(await page.textContent('#toast')).includes('nach dem Füttern')) fail('Glas: Höhepunkt vor dem Füttern wird angenommen');
  await page.click('#push .actionbar [data-act="back"]');
  const card = async () => { await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3); s.bake = null; s.parked = []; s.bread = { ...s.bread, base: 'weiss', presetId: null, nuts: false, seeds: false }; localStorage.sourboi_v3 = JSON.stringify(s); }); await page.reload(); await tab('brot'); await page.click('#main [data-act="openPreset"] >> nth=0'); await page.click('#push [data-act="bakeNow"]'); await page.click('#push [data-act="startPick"][data-arg="new"]'); await page.click('#push [data-act="toWhen"]'); await page.click('#push [data-act="whenGo"]'); await page.click('#bake [data-act="bakeNext"]'); };
  // Nur getestet: Fütterung aus dem Kochmodus verschwindet wieder, Rückgängig bringt sie zurück
  const b4 = await ST(s => s); await card();
  if (await ST(s => s.log.length) !== b4.log.length + 1) fail('Kochmodus trägt die Fütterung nicht ein');
  await page.click('#bake [data-act="bakeClose"]'); await page.click('#main [data-act="bakeEnd"]'); await page.click('#dlg button:has-text("nur ein Test")');
  if (!(await ST(s => s.log.length === b4.log.length && s.lastFeed === b4.lastFeed && s.storageMode === b4.storageMode && s.feedHistory.length === b4.feedHistory.length))) fail('Test-Teig hinterlässt Spuren im Glas');
  await page.click('#toast-undo'); if (await ST(s => s.log.length) !== b4.log.length + 1) fail('Rückgängig nach Test');
  // Freie Zeit bis 0:00 oder über Mitternacht: keine falsche Warnung, danach schon
  await page.click('#main [data-act="bakeOpen"]').catch(() => page.click('#main [data-act="bakeOpen"] >> nth=0'));
  for (const [von, bis, uhr, ok] of [['08:00', '00:00', 16, true], ['08:00', '00:00', 23, true], ['08:00', '00:00', 0, true], ['08:00', '00:00', 3, false], ['08:00', '01:00', 1, true], ['08:00', '01:00', 2, false], ['08:00', '22:00', 23, false]]) {
    await page.clock.setFixedTime(new Date('2027-01-16T10:00:00'));
    await page.evaluate(([von, bis, uhr]) => { const s = JSON.parse(localStorage.sourboi_v3); s.workDays = []; s.dayTypes = {}; s.freeWindows = [{ start: von, end: bis }]; const b = s.bake, now = Date.now(); b.phase = 'pause'; b.i = 0; b.hold = 0; b.subs = {}; b.startMs = now; const goal = new Date('2027-01-' + (uhr < 8 ? 17 : 16) + 'T' + String(uhr).padStart(2, '0') + ':00:00').getTime(); b.hold = goal - now; b.holdFrom = 1; b.d.peak = 0; localStorage.sourboi_v3 = JSON.stringify(s); }, [von, bis, uhr]);
    await page.reload(); await page.click('#main [data-act="bakeOpen"]');
    const txt = await page.textContent('#bake'); if (!txt.includes((uhr < 8 ? 'morgen ' : 'heute ') + String(uhr).padStart(2, '0') + ':00')) fail(`Zeiten-Test trifft ${uhr} Uhr nicht`);
    if (txt.includes('liegt außerhalb deiner Zeiten') === ok) fail(`Frei ${von} bis ${bis}: ${uhr} Uhr wird falsch bewertet`);
    await page.click('#bake [data-act="bakeClose"]');
  }
  await page.clock.setFixedTime(new Date());
  // Logbuch: nachtragen, Datum ändern, löschen
  await tab('brot'); await page.click('#main [data-arg="log"]'); const nl = () => page.evaluate(() => JSON.parse(localStorage.sourboi_v3).bakeLog.length), l1 = await nl();
  await page.click('#push [data-act="logAdd"]'); await page.fill('#dlg-in', 'Omas Hefezopf'); await page.keyboard.press('Enter'); await page.waitForSelector('#push [data-inp="resWhen"]'); await overflow('Logbuch Eintrag');
  await page.fill('#push [data-inp="resWhen"]', '2025-03-02T10:00'); await page.dispatchEvent('#push [data-inp="resWhen"]', 'change'); await page.click('#push [data-act="resSave"]');
  if (await nl() !== l1 + 1 || !(await page.textContent('#push')).includes('März 2025')) fail('Logbuch: Nachtragen mit Datum');
  await page.click('#push [data-act="logOpen"]:has-text("Omas Hefezopf")'); await page.click('#push [data-act="logDelete"]'); if (await nl() !== l1) fail('Logbuch: Löschen');
  await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3); s.starters = s.keepSt; s.bakeLog = s.keepLog; s.bake = null; s.parked = []; delete s.keepSt; delete s.keepLog; localStorage.sourboi_v3 = JSON.stringify(s); }); await page.reload(); await tab('brot');
  // Hefe: Umrechner in beide Richtungen, Umschalter in der Pizza
  await tab('problem'); await page.click('#main [data-arg="yeast"]');
  const yv = k => page.inputValue(`#push [data-inp="${k}"]`);
  await page.fill('#push [data-inp="yeastFresh"]', '10'); if (await yv('yeastDry') !== '3,3') fail('Hefe: 10 g frisch ergibt ' + await yv('yeastDry'));
  await page.fill('#push [data-inp="yeastDry"]', '1,5'); if (await yv('yeastFresh') !== '4,5') fail('Hefe: 1,5 g trocken ergibt ' + await yv('yeastFresh'));
  await page.fill('#push [data-inp="yeastDry"]', ''); if (/NaN|undefined/.test(await page.textContent('#push'))) fail('Hefe: leeres Feld');
  await overflow('Hefe umrechnen'); await tab('brot'); await page.click('#main [data-act="openPizza"][data-arg="poolish"]');
  const yr = () => page.$$eval('#push .row', e => (e.map(x => x.textContent).find(t => /hefe/i.test(t)) || '').replace(/\s/g, ''));
  const y1 = await yr(); await page.click('#push [data-act="yeast"][data-arg="frisch"]'); const y2 = await yr();
  if (y1 !== 'Instant-Trockenhefe2g' || y2 !== 'FrischeHefe6g') fail(`Hefe im Poolish: ${y1} zu ${y2}`);
  await page.click('#push [data-act="yeast"][data-arg="trocken"]'); await tab('brot');
  // Anpassen
  await tab('brot');
  await page.click('#main [data-act="openPreset"] >> nth=0');
  await page.click('#push [data-act="adjust"]');
  for (const v of ['teig', 'fein']) { await page.click(`#push [data-act="adjustView"][data-arg="${v}"]`); await overflow('Anpassen ' + v); }

  // Ruhezeit lief schon vorher: 9,5 Std., eine davon vorbei, bleiben 8,5 (Fall aus Leonarts Video)
  await setBread('vollkorn'); await toWhen('ripe'); await page.click('#push [data-act="whenGo"]');
  const T = x => page.textContent('#bake ' + x), title0 = await T('.ck-title');
  await page.click('#bake [data-act="bakeNext"]');
  const rest = await T('.ck-title'), mins = x => { const h = /(\d+) Std/.exec(x), m = /(\d+) Min/.exec(x); return (h ? h[1] * 60 : 0) + (m ? +m[1] : 0); };
  if (rest === title0 || !(await T('.ck-kicker')).includes('erledigt')) fail('Nach dem Abhaken kommt nicht die Ruhezeit: ' + rest);
  for (let k = 0; k < 4; k++) await page.click('#bake [data-act="pastAdj"][data-arg="1"]');
  const total = mins(await T('[data-box="pauseAdj"] b')), past = mins(await T('[data-box="pastAdj"] b')), left = mins(await T('.ck-result b'));
  if (past !== 60 || Math.abs(total - past - left) > 1) fail(`Ruhezeit ${total}, vorbei ${past}, noch ${left} Min`);
  await overflow('Ruhezeit einstellen');
  await page.click('#bake [data-act="bakeNext"]');
  if (await T('.ck-title') !== rest) fail('Titel springt zum nächsten Schritt');
  if (!new RegExp(`^${Math.floor((left - 1) / 60)}:|^${Math.floor(left / 60)}:`).test(await T('[data-to]'))) fail('Countdown passt nicht: ' + await T('[data-to]'));
  // Zurück und nochmal abhaken: die schon vergangene Zeit steht wieder drin
  await page.click('#bake [data-act="bakePrev"]'); await page.click('#bake [data-act="bakeNext"]');
  if (mins(await T('[data-box="pastAdj"] b')) !== 60) fail('Vergangene Zeit geht beim Zurückgehen verloren');
  for (let k = 0; k < 4; k++) await page.click('#bake [data-act="pastAdj"][data-arg="-1"]');
  if (!(await T('[data-box="pastAdj"] b')).includes('nichts')) fail('Vergangene Zeit lässt sich nicht auf null stellen');
  await page.click('#bake [data-act="bakeNext"]');
  // Zeit um: Titel bleibt bei der Ruhezeit, der nächste Schritt steht nur als Ausblick da
  await page.clock.setFixedTime(new Date(Date.now() + 16 * 3600000)); await page.reload(); await page.click('#main [data-act="bakeOpen"]');
  if (await T('.ck-title') !== rest || !(await T('.ck-kicker')).includes('Zeit ist um')) fail('Abgelaufene Ruhezeit zeigt ' + await T('.ck-title'));
  await page.click('#bake [data-act="moreTime"]');
  if (!/^(30:00|29:5\d)$/.test(await T('[data-to]'))) fail('Mehr Zeit geben: ' + await T('[data-to]'));
  await page.clock.setFixedTime(new Date());
  // Rückmeldung übersprungen: das Brot steht trotzdem im Verlauf, und zwar einmal
  for (const how of ['back', 'resSkip', 'resSave']) {
    await setBread('weiss'); await toWhen('new'); await page.click('#push [data-act="whenGo"]');
    const n0 = await page.evaluate(() => JSON.parse(localStorage.sourboi_v3).bakeLog.length);
    await walk('Verlauf ' + how); await page.click('#bake [data-act="bakeNext"]');
    await page.click(`#push [data-act="${how}"]`);
    const n1 = await page.evaluate(() => JSON.parse(localStorage.sourboi_v3).bakeLog.length);
    if (n1 !== n0 + 1) fail(`Verlauf nach ${how}: ${n1 - n0} Einträge`);
  }
  // Unlesbarer Speicher: App startet, die Rohdaten bleiben als Kopie liegen
  for (const raw of ['{"starters":[{"na', '{"starters":null}']) {
    await page.evaluate(x => { localStorage.removeItem('sourboi_v3_defekt'); localStorage.sourboi_v3 = x; }, raw);
    await page.reload();
    if (await page.evaluate(() => localStorage.sourboi_v3_defekt) !== raw) fail('Keine Kopie der defekten Daten');
    if (!(await page.textContent('#main')).includes('Kein Teig unterwegs')) fail('App startet mit defekten Daten nicht');
  }
  }
  if (part === 'f') { // Offene Datumsfelder bleiben beim Neuzeichnen dasselbe Element (sonst klappt am iPhone der Kalender zu)
    let hits = 0;
    const hold = async (where, sel, vals) => {
      await page.focus(sel); await page.evaluate(s => { window.__f = document.querySelector(s); }, sel);
      for (const v of vals) {
        await page.evaluate(v => { window.__f.value = v; ['input', 'change'].forEach(t => window.__f.dispatchEvent(new Event(t, { bubbles: true }))); document.dispatchEvent(new Event('visibilitychange')); }, v);
        const r = await page.evaluate(s => ({ same: document.querySelector(s) === window.__f && document.activeElement === window.__f, val: window.__f.value, n: document.querySelectorAll(s).length }), sel);
        if (!r.same || r.val !== v || r.n !== 1) fail(`${where}: Feld bleibt nicht offen ` + JSON.stringify(r));
      }
      hits++;
    };
    const day = (d, t) => { const x = new Date(Date.now() + d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}T${t}`; };
    await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3 || '{}'), t = new Date(Date.now() - 4 * 864e5).toISOString(); s.starters = [{ id: 'z1', name: 'Zeno', type: 'weizen', starterActive: true, storageMode: 'raum', lastFeed: t, feedHistory: [], log: [{ t, k: 'feed', where: 'raum' }] }]; s.bakeLog = [{ t: Date.now() - 864e5, name: 'Brot', base: 'weiss', weight: 750 }]; localStorage.sourboi_v3 = JSON.stringify(s); });
    await page.reload(); const go = t => page.click(`.tabs [data-arg="${t}"]`);
    await go('problem'); await page.click('#main [data-arg="log"]'); await page.click('#push [data-arg="glas"]'); await page.click('#push [data-act="roundOpen"]');
    await hold('Glas-Eintrag', '#push [data-inp="round"][data-k="fridge"]', [day(-3, '10:55'), day(-3, '17:55'), '', day(-3, '20:30')]);
    if (await page.locator('#push [data-act="roundClear"]').count() !== 1) fail('Rest der Seite wird bei offenem Feld nicht erneuert');
    await page.click('#push [data-act="roundSave"]');
    if (await page.evaluate(() => new Date(JSON.parse(localStorage.sourboi_v3).starters[0].fridgeSince).getHours()) !== 20) fail('Letzte Auswahl geht verloren');
    await page.click('#push [data-arg="back"][data-act="logView"]'); await page.click('#push [data-act="logOpen"]'); await hold('Logbuch', '#push [data-inp="resWhen"]', [day(-2, '10:00'), day(-2, '11:00')]); await page.click('#push [data-act="back"]'); await page.click('#push [data-act="back"]');
    await page.click('#main [data-arg="windows"]'); await hold('Deine Zeiten', '#push [data-list="freeWindows"][data-k="end"]', ['23:00', '00:00']); await page.click('#push [data-act="back"]');
    await go('brot'); await page.click('#main [data-act="openPizza"][data-arg="poolish"]'); await page.click('#push [data-act="bakeNow"], #push .actionbar .btn'); await hold('Pizza essen', '#push [data-inp="pzEat"]', [day(2, '17:30'), day(3, '18:00')]); await go('brot').catch(() => {}); await page.reload();
    await go('brot'); await page.click('#main [data-act="openPreset"] >> nth=0'); await page.click('#push [data-act="bakeNow"]'); await page.click('#push [data-act="startPick"][data-arg="new"]'); await page.click('#push [data-act="toWhen"]');
    for (const m of ['spaeter', 'ziel']) { await page.click(`#push [data-arg="${m}"]`); await hold('Wann, ' + m, `#push [data-inp="${m === 'ziel' ? 'whenTarget' : 'whenLater'}"]`, [day(2, '10:00'), day(3, '16:00')]); }
    await page.click('#push [data-arg="jetzt"], #push [data-arg="now"]'); await page.click('#push [data-act="whenGo"]'); await page.click('#bake [data-act="bakeNext"]');
    await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3), b = s.bake; b.phase = 'pause'; b.startMs = Date.now() - 36e5; localStorage.sourboi_v3 = JSON.stringify(s); }); await page.reload(); await page.click('#main [data-act="bakeOpen"]');
    for (let i = 0; i < 3 && !(await page.locator('#bake [data-inp="pauseStart"]').count()); i++) await page.click('#bake button:has-text("Schon vorbei"), #bake button:has-text("anpassen"), #bake summary').catch(() => {});
    if (await page.locator('#bake [data-inp="pauseStart"]').count()) { await page.evaluate(() => document.querySelectorAll('#bake details').forEach(d => { d.open = true; })); const hm = n => { const d = new Date(Date.now() - n * 6e4); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }; await hold('Pause seit', '#bake [data-inp="pauseStart"]', [hm(30), hm(90)]); }
    await page.click('#bake [data-act="bakeClose"]'); await page.click('#main [data-act="shift"], #main button:has-text("Verschieben")'); await hold('Verschieben', '#push [data-inp="shiftAt"]', [day(1, '18:00'), day(1, '19:00')]);
    console.log(`Teil f: ${hits} Datumsfelder geprüft`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
  }
  if (part === 'f') { // Echte Zeiten: kürzere Pause wird gemerkt, erklärt und beim nächsten Mal gezeigt
    const J = () => page.evaluate(() => JSON.parse(localStorage.sourboi_v3));
    const start = async () => { await page.click('.tabs [data-arg="brot"]'); await page.click('#main [data-act="openPreset"] >> nth=0'); await page.click('#push [data-act="bakeNow"]'); await page.click('#push [data-act="startPick"][data-arg="new"]'); await page.click('#push [data-act="toWhen"]'); await page.click('#push [data-act="whenGo"]'); };
    // Teig durchlaufen. want: Pausenschlüssel zu Stunden, sonst volle Zeit aus der App
    const bake = async (hours, seen) => {
      for (let n = 0; n < 60; n++) {
        const b = (await J()).bake; if (!b) return;
        if (b.phase === 'ready') { const l = page.locator('#bake .ck-last'); seen.push([b.i, await l.count() ? await l.textContent() : '']); }
        if (b.phase === 'pause') {
          if (await page.locator('#bake .ck-task:not(.on)').count()) { await page.click('#bake .ck-task:not(.on)'); continue; }
          await page.evaluate(h => { const s = JSON.parse(localStorage.sourboi_v3); s.bake.startMs -= h * 36e5; localStorage.sourboi_v3 = JSON.stringify(s); }, hours[b.i] || 0.2);
          await page.reload(); await page.click('#main [data-act="bakeOpen"]');
          const on = await page.evaluate(() => { const c = document.getElementById('ck-body'), h = document.querySelector('.ck-now'); c.scrollTop = 999; const r = h.getBoundingClientRect(); return r.top >= 0 && r.bottom <= c.getBoundingClientRect().top + 1; }); if (!on) fail('Kopf bleibt beim Scrollen nicht stehen');
        }
        await page.click('#bake [data-act="bakeNext"]');
      }
      fail('Teig endet nicht');
    };
    await page.evaluate(() => localStorage.clear()); await page.reload();
    const seen1 = [], seen2 = []; await start(); await bake({ 0: 8, 3: 1 }, seen1);
    let e = (await J()).bakeLog.slice(-1)[0], by = k => (e.times || []).find(t => t.k === k) || {};
    if (seen1.some(x => x[1])) fail('Letztes Mal erscheint ohne Vorgeschichte');
    if (Math.abs(by('peak').h - 8) > 0.05 || Math.abs(by('proof').h - 1) > 0.05 || !(by('proof').def > 4) || !(by('bulk').h < 1)) fail('Zeiten falsch gemerkt: ' + JSON.stringify(e.times));
    await overflow('Rückmeldung mit Zeiten'); const T = () => page.textContent('#push');
    if (!(await T()).includes('Trag oben ein') || !/Stückgare.*kürzer/.test(await T())) fail('Zeiten fehlen in der Rückmeldung');
    await page.click('#push [data-act="resGood"]'); if (!(await T()).includes('kannst du wieder so machen')) fail('Hinweis bei gutem Ergebnis');
    await page.click('#push [data-act="resBad"][data-arg="Zu dicht"]'); if (!(await T()).includes('mehr Zeit')) fail('Hinweis bei dichtem Brot');
    await page.click('#push [data-act="resSave"]'); await start(); await bake({}, seen2);
    if (!seen2.some(x => /Letztes Mal: 1 Std\..*Zu dicht/.test(x[1]))) fail('Letztes Mal fehlt beim Einstellen: ' + JSON.stringify(seen2));
    console.log('Teil f: echte Zeiten geprüft');
    await page.evaluate(() => localStorage.clear()); await page.reload();
  }
  if (part === 'f') { // Hungriges Glas meldet sich, ein sattes nicht
    await page.evaluate(() => localStorage.clear()); await page.reload();
    const add = async (n, where) => { await page.click('.tabs [data-arg="starter"]'); await page.click('[data-act="addStarter"]:visible >> nth=0'); await page.fill('[data-inp="addName"]', n); await page.click('[data-act="addNext"]'); await page.click('[data-act="addOrigin"][data-arg="existing"]'); await page.click(`[data-act="addStorage"][data-arg="${where}"]`); await page.click('[data-act="addFinish"]'); if (await page.locator('#push [data-act="back"]').count()) await page.click('#push [data-act="back"]'); };
    await add('Warm', 'raum'); await add('Kalt', 'kuehlschrank');
    const age = async (w, k) => { await page.evaluate(([w, k]) => { const s = JSON.parse(localStorage.sourboi_v3); s.starters.forEach(x => { const t = new Date(Date.now() - (x.name === 'Warm' ? w : k) * 36e5).toISOString(); x.lastFeed = t; x.feedHistory = [{ time: t }]; x.log = [{ t, k: 'feed', where: x.name === 'Warm' ? 'raum' : 'kalt' }]; }); localStorage.sourboi_v3 = JSON.stringify(s); }, [w, k]); await page.reload(); };
    const rows = () => page.evaluate(() => [...document.querySelectorAll('#main .srow')].map(r => [r.querySelector('h3').textContent, (r.querySelector('.hungry') || {}).textContent || '', [...r.querySelectorAll('.btn')].map(b => b.dataset.act).join()]));
    const is = async (w, k, want, label) => { await age(w, k); const r = await rows(), got = r.filter(x => x[1]).map(x => x[0]).join(); if (got !== want) fail(`Hunger ${label}: ${JSON.stringify(r)}`); return r; };
    await is(23, 24 * 6.9, '', 'zu früh'); let r = await is(25, 24 * 6.9, 'Warm', 'Raum'); if (!/^feed$/.test(r[0][2])) fail('Hungriges Glas bietet nicht Füttern an: ' + r[0][2]);
    r = await is(5, 24 * 7.1, 'Kalt', 'Kühlschrank'); if (r[0][0] !== 'Kalt' || r[0][2] !== 'feedOut,feed') fail('Hungriges Glas nicht oben oder Knöpfe falsch: ' + JSON.stringify(r));
    r = await is(5, 24 * 16.1, 'Kalt', 'lange'); if (!r[0][1].includes('seit 16 Tagen')) fail('Lange hungrig: ' + r[0][1]); await overflow('Hungriges Glas');
    await page.click('#main [data-act="feed"]'); if ((await rows()).some(x => x[1])) fail('Nach dem Füttern immer noch Hunger');
    if ((await page.evaluate(() => JSON.parse(localStorage.sourboi_v3).starters.find(x => x.name === 'Kalt').storageMode)) !== 'kuehlschrank') fail('Glas bleibt nicht kalt');
    console.log('Teil f: Hunger geprüft'); await page.evaluate(() => localStorage.clear()); await page.reload();
  }
  if (part === 'f') { // Datensicherung: sichern, einspielen, zurückholen, kaputte Dateien
    const fs = require('fs'), LS = k => page.evaluate(x => localStorage.getItem(x), k), S0 = async () => JSON.parse(await LS('sourboi_v3'));
    const more = async () => { await page.click('.tabs [data-arg="problem"]'); await page.click('#main [data-arg="backup"]'); };
    const load = async text => { const [c] = await Promise.all([page.waitForEvent('filechooser'), page.click('#push [data-act="backupLoad"]')]);
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // wie am iPhone: Seite wird vorher neu gezeichnet
      await c.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await page.waitForSelector('#dlg button'); };
    const boot = async click => { await Promise.all([page.waitForEvent('load'), page.click(click)]); await page.waitForSelector('#main h2'); };
    await page.evaluate(() => { const s = JSON.parse(localStorage.sourboi_v3 || '{}'), n = Date.now(), t = new Date(n - 9e6).toISOString();
      Object.assign(s, { starters: [{ id: 'g1', name: 'Öfchen <b>', type: 'weizen', starterActive: true, storageMode: 'raum', lastFeed: t, feedHistory: [{ time: t }], log: [{ t, k: 'feed', where: 'raum' }] }], bakeLog: [1, 2, 3].map(i => ({ t: n - i * 1e7, name: 'Brot ' + i, base: 'weiss', weight: 750 })) }); localStorage.sourboi_v3 = JSON.stringify(s); });
    await page.reload(); if (!(await page.textContent('#main')).includes('3 neue Einträge')) fail('Hinweis auf fehlende Sicherung');
    await overflow('Jetzt mit Hinweis'); await more(); await overflow('Daten sichern');
    await page.evaluate(() => { navigator.canShare = () => false; });
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#push [data-act="backupSave"]')]);
    const text = fs.readFileSync(await dl.path(), 'utf8'), a = await S0();
    if (!/^DoughBoi-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename())) fail('Dateiname ' + dl.suggestedFilename());
    if (JSON.stringify(JSON.parse(text).data) !== JSON.stringify(a)) fail('Datei enthält nicht den ganzen Stand');
    // Teilen: Abbruch zählt nicht als gesichert, ein Fehler führt zum Download
    for (const [err, saved] of [['AbortError', false], ['NotAllowedError', true], ['', true]]) {
      await page.evaluate(e => { navigator.canShare = () => true; navigator.share = async () => { if (e) throw new DOMException('x', e); }; }, err);
      const b = (await S0()).savedAt; await page.waitForTimeout(20);
      const d = err === 'NotAllowedError' ? page.waitForEvent('download') : null;
      await page.click('#push [data-act="backupSave"]'); if (d) await d; await page.waitForTimeout(80);
      if (((await S0()).savedAt !== b) !== saved) fail(`Teilen ${err || 'ok'}: falsch als gesichert vermerkt`);
    }
    // Falsche Dateien ändern nichts
    const c0 = await LS('sourboi_v3'), J = JSON.parse(text), bad = (k, v) => JSON.stringify({ ...J, data: { ...J.data, [k]: v } });
    for (const t of ['', 'quatsch', '{}', 'null', text.slice(0, -40), JSON.stringify(J.data), bad('starters', null), bad('bakeLog', [null]), bad('bakeLog', [{ t: 'x', name: 'y' }]), bad('starters', [{ id: '"><img>', name: 'x' }]), bad('bake', 5)]) {
      await load(t); if (!(await page.textContent('#dlg')).includes('keine Sicherung')) fail('Falsche Datei angenommen: ' + t.slice(0, 40)); await page.click('#dlg button');
    }
    if (await LS('sourboi_v3') !== c0) fail('Falsche Datei hat Daten verändert');
    // Leere App: Einspielen bringt alles zurück, danach geht es auch wieder rückwärts
    await page.evaluate(() => localStorage.clear()); await page.reload(); await more(); await load(text);
    const q = await page.textContent('#dlg'); if (!q.includes('1 Glas') || !q.includes('3 Einträge')) fail('Vorschau: ' + q);
    await page.click('#dlg button >> nth=1'); if (await page.evaluate(() => (JSON.parse(localStorage.sourboi_v3 || '{}').starters || []).length)) fail('Abbrechen spielt trotzdem ein');
    await load(text); await overflow('Einspielen'); await boot('#dlg button >> nth=0');
    if (JSON.stringify((await S0()).bakeLog) !== JSON.stringify(a.bakeLog) || (await S0()).starters[0].name !== 'Öfchen <b>') fail('Einspielen unvollständig');
    if (!(await page.textContent('#toast')).includes('eingespielt') || await LS('sourboi_v3_probe') !== null) fail('Meldung oder Probe nach dem Einspielen');
    await more(); await page.click('#push [data-act="backupPrev"]'); await boot('#dlg button >> nth=0'); if ((await S0()).starters.length) fail('Zurückholen');
    await more(); await page.click('#push [data-act="backupPrev"]'); await boot('#dlg button >> nth=0'); if ((await S0()).starters.length !== 1) fail('Zurückholen, zweites Mal');
    // Eine Sicherung, mit der die App abstürzt, nimmt sich selbst zurück
    const n0 = errors.length; await more(); await load(bad('bake', { id: 'kaputt', phase: 'do', i: 0 })); await page.click('#dlg button >> nth=0');
    await page.waitForFunction(() => /startet die App nicht/.test(document.getElementById('toast').textContent), null, { timeout: 5000 }).catch(() => fail('Kaputte Sicherung wird nicht zurückgenommen'));
    for (let k = 0; k < 20 && errors.length === n0; k++) await page.waitForTimeout(100); // Fehlermeldung kommt unter Last etwas später an
    if (errors.length === n0) fail('Absturz-Test hat keinen Absturz ausgelöst'); errors.length = n0;
    if ((await S0()).starters.length !== 1 || (await S0()).bake) fail('Stand nach Rücknahme');
  }
  errors.forEach(e => fail('JS: ' + e));
  console.log(`Teil ${part}: ${checked} Rezepte geprüft, ${fails} Fehler`);
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
