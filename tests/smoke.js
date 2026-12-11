// Smoke-Test für SourBoi. Start aus dem Repo-Ordner:
//   python3 -m http.server 8765 &   dann   node tests/smoke.js
// Prüft bei 360 px Breite: keine JS-Fehler, kein Überlauf nach rechts,
// Summenprobe (Zutaten ergeben das Teiggewicht) für alle Vorlagen mal alle Gewichte.
const { chromium } = require('playwright');
const URL = process.env.SOURBOI_URL || 'http://localhost:8765/index.html';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  let fails = 0;
  const fail = msg => { fails++; console.log('FEHLER: ' + msg); };

  const overflow = async (where) => {
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > 361) fail(`Überlauf nach rechts (${w} px) in ${where}`);
  };

  for (const tab of ['ansetzen', 'fuettern', 'problem', 'rezepte']) {
    await page.click(`.tab-item[data-tab="${tab}"]`);
    await overflow('Tab ' + tab);
  }

  const presets = await page.$$eval('#preset-row [data-preset]', els => els.map(e => e.dataset.preset));
  if (!presets.length) fail('keine Vorlagen gefunden');
  let checked = 0;
  for (const p of presets) {
    for (const w of ['500', '750', '1000']) {
      await page.click(`#preset-row [data-preset="${p}"]`);
      await page.click(`#bread-weight-seg [data-weight="${w}"]`);
      const res = await page.evaluate(() => {
        const num = s => (s.match(/[\d.]+/g) || []).map(Number).reduce((a, b) => a + b, 0);
        const sum = [...document.querySelectorAll('#recipe-ingredients .ingredient-row strong')]
          .reduce((a, el) => a + num(el.textContent), 0);
        const dough = num(document.querySelector('#recipe-stats .stat-box strong').textContent);
        return { sum, dough };
      });
      // Rundung: jede Zeile auf 1 g gerundet, Toleranz daher ein paar Gramm
      if (Math.abs(res.sum - res.dough) > 5) fail(`Summenprobe ${p}/${w} g: Zutaten ${res.sum} g, Teig ${res.dough} g`);
      checked++;
      await overflow(`Vorlage ${p} ${w} g`);
    }
  }
  errors.forEach(e => fail('JS: ' + e));
  console.log(`${checked} Rezepte geprüft, ${fails} Fehler`);
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
