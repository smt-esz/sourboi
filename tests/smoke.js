// Smoke-Test für DoughBoi (ab v14, Reiter: Jetzt, Teige, Gläser, Mehr). Start aus dem Repo-Ordner:
//   python3 -m http.server 8765 &   dann   node tests/smoke.js
// Prüft bei 360 px Breite: keine JS-Fehler, kein Überlauf nach rechts,
// Summenprobe (Zutaten ergeben das Teiggewicht) für alle Schnellwahl-Brote und alle
// Grundteig-Zusatz-Kombinationen mal 500/750/1000 g, Rückmeldung nach dem Backen,
// Ablauf zeitlich aufsteigend, Planung (Wann passt es dir), Starter anlegen und füttern,
// Kochmodus: Einstieg mittendrin, Mengen je Schritt, Pause anpassen, Timer-Link, alle Schritte bis zum Ende.
const { chromium } = require('playwright');
const URL = process.env.SOURBOI_URL || 'http://localhost:8765/index.html';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  page.setDefaultTimeout(5000);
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
  await page.click('#main [data-act="goFeed"]');
  await page.click('#push [data-act="toFridge"]');
  await back();
  if (!(await page.textContent('#main')).includes('Ruht im Kühlschrank')) fail('In den Kühlschrank wirkt nicht');
  await page.click('#main [data-act="feedOut"]');
  await overflow('Heute');

  for (const t of ['starter', 'heute', 'brot', 'problem']) {
    await tab(t);
    await overflow('Reiter ' + t);
  }
  if (!(await page.textContent('#main')).includes('Schimmel')) fail('Reiter Problem zeigt den Schimmel-Hinweis nicht');
  for (const p of ['timer', 'windows', 'discard', 'pizza', 'about']) {
    await tab('problem');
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
      await page.click('#main [data-arg="config"]');
      await page.click(`#push [data-act="${extra}"]`);
      await page.click(`#push [data-act="cfgBase"][data-arg="${base}"]`);
      await overflow(`Konfigurator ${base} ${extra}`);
      await page.click('#push [data-act="openBread"]');
      await sumCheck(`${base} ${extra}`);
      checked++;
    }
  }
  await tab('brot');
  await page.click('#main [data-arg="config"]');
  await page.click('#push [data-act="cfgPur"]');
  await page.click('#push [data-act="cfgBase"][data-arg="weiss"]');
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
  await page.click('#push [data-act="cfgPur"]');
  await page.click('#push [data-act="cfgBase"][data-arg="vollkorn"]');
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

  // Wann passt es dir: Jetzt, Später, Feste Zeit, freie Tage. Uhr steht für den Test auf festen Zeiten.
  const setBread = (base) => page.evaluate(base => { const st = JSON.parse(localStorage.getItem('sourboi_v3')); st.bake = null; st.bread = { ...st.bread, base, nuts: false, seeds: false, presetId: null }; st.dayTypes = {}; localStorage.setItem('sourboi_v3', JSON.stringify(st)); }, base);
  const toWhen = async (pick) => {
    await page.reload(); await tab('brot');
    await page.click('#main [data-arg="config"]'); await page.click('#push [data-act="openBread"]'); await page.click('#push [data-act="bakeNow"]');
    if (pick) await page.click(`#push [data-act="startPick"][data-arg="${pick}"]`);
    await page.click('#push [data-act="toWhen"]');
  };
  const doneText = () => page.textContent('#push .opt.active .opt-top b');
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
        if (await page.isVisible('#dlg')) await page.click('#dlg [data-i="0"]');
        await page.click('#bake [data-act="bakeView"][data-arg="uebersicht"]');
        const ist = await page.$$eval('#bake .ck-list [data-act="bakeJump"]', e => e[e.length - 1].textContent);
        if (!ist.includes(soll.slice(-5))) fail(`${label}: Vorschlag ${soll}, Kochmodus ${ist}`);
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

  // Einstieg mittendrin: Starter ist reif
  await tab('brot');
  await page.click('#main [data-act="openPreset"][data-arg="weiss"]');
  await page.click('#push [data-act="bakeNow"]');
  await page.click('#push [data-act="startPick"][data-arg="ripe"]');
  await overflow('Einstieg');
  await page.click('#push [data-act="toWhen"]');
  await page.click('#push [data-act="whenGo"]');
  if (await page.isVisible('#dlg')) await page.click('#dlg [data-i="0"]');
  await page.waitForTimeout(100);
  if (!(await page.textContent('#bake .ck-title')).includes('Teig mischen')) fail('Einstieg mit reifem Starter landet nicht beim Teig');
  // Haken bleibt, Rest kommt in den Kühlschrank
  for (const el of await page.$$eval('#bake .ck-item', e => e.map(x => x.dataset.arg))) await page.click(`#bake [data-act="bakeCheck"][data-arg="${el}"]`);
  await page.click('#bake [data-act="bakeNext"]');
  if (!(await page.textContent('#bake')).includes('Teig ruht ohne Salz')) fail('Nach dem Mischen kommt keine Pause');
  const fridge = await page.evaluate(() => JSON.parse(localStorage.getItem('sourboi_v3')).starters[0].storageMode);
  if (fridge !== 'kuehlschrank') fail('Rest im Glas wurde nicht in den Kühlschrank gestellt');
  await page.click('#bake [data-act="bakeClose"]');
  // Alle Teige komplett durchspielen: Mengen je Schritt, Lage des Titels, Pause anpassen, Timer
  for (const base of ['weiss', 'misch-hell', 'vollkorn', 'roggen']) {
    for (const extra of [{}, { nuts: true }, { seeds: true }]) {
      const label = `Kochmodus ${base} ${Object.keys(extra)}`;
      const dough = await page.evaluate(([base, extra]) => {
        const st = JSON.parse(localStorage.getItem('sourboi_v3'));
        st.bake = null; st.bread = { ...st.bread, base, nuts: false, seeds: false, presetId: null, weight: 750, ...extra };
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
      let sum = 0, steps = 0, adj = 0, lastT = '';
      for (;;) {
        if (++steps > 40) { fail(label + ' endet nicht'); break; }
        const v = await page.evaluate(() => {
          const b = document.querySelector('.ck-title').getBoundingClientRect(), c = document.querySelector('#ck-body').getBoundingClientRect();
          const num = x => parseFloat(x.replace(',', '.')) || 0;
          const it = [...document.querySelectorAll('.ck-items .ck-item')].map(e => [e.querySelector('.ck-name').textContent, num(e.querySelector('.num').textContent)]);
          return { ok: b.top >= c.top - 1, title: document.querySelector('.ck-title').textContent, it, pause: !!document.querySelector('.ck-adj'), href: (document.querySelector('[data-timer]') || {}).href || '', text: document.querySelector('.ck-adj small') ? document.querySelector('.ck-adj small').textContent : '', prim: document.querySelector('#bake [data-act="bakeNext"]').textContent };
        });
        if (v.prim !== 'Brot ist fertig' && !(await page.$('#bake .ck-learn p'))) fail(`${label}: keine Notiz bei "${v.title}"`);
        if (!v.ok) fail(`${label}: Titel "${v.title}" liegt außerhalb des Bildes`);
        await overflow(`${label} ${v.title}`);
        if (v.pause) {
          const m0 = Number((v.href.match(/text=(\d+)$/) || [])[1]);
          if (!/^shortcuts:\/\/run-shortcut\?name=Timer&input=text&text=\d+$/.test(v.href)) fail(`${label}: Timer-Link falsch: ${v.href}`);
          await page.click('#bake [data-act="pauseAdj"][data-arg="1"]');
          const m1 = await page.evaluate(() => Number(document.querySelector('[data-timer]').href.match(/text=(\d+)$/)[1]));
          if (!(m1 > m0)) fail(`${label}: Pause "${v.title}" lässt sich nicht verlängern (${m0} auf ${m1})`);
          adj++;
        } else if (!v.title.includes('füttern')) sum += v.it.filter(([n]) => !/^(Der ganze Sauerteig|Quellstück)/.test(n)).reduce((a, [, g]) => a + g, 0);
        if (v.prim === 'Brot ist fertig') break;
        await page.click('#bake [data-act="bakeNext"]');
      }
      if (Math.abs(sum - dough) > 6) fail(`${label}: Mengen in den Schritten ${sum.toFixed(0)} g, Teig ${dough.toFixed(0)} g`);
      if (adj < 5) fail(`${label}: nur ${adj} Pausen`);
      checked++;
    }
  }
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
  if (!(await page.textContent('#main')).includes('Kein Teig unterwegs')) fail('Brot läuft nach Beenden noch');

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
