// Ausführen: node tests/claims.test.js
// Prüft ehrliche Angaben: noindex überall, ENTWURF-Rechtsseiten, Preise als „geplant“, keine erfundenen Claims.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };

const pages = fs.readdirSync(root).filter((f) => f.endsWith('.html'));

t('alle Seiten haben noindex', () => {
  assert.ok(pages.length >= 5);
  for (const f of pages) assert.match(read(f), /<meta name="robots" content="noindex, nofollow">/, f);
});
t('Rechtsseiten existieren und sind als ENTWURF markiert', () => {
  for (const f of ['impressum.html', 'datenschutz.html']) {
    const s = read(f);
    assert.match(s, /ENTWURF/, f);
    assert.match(s, /\[PLATZHALTER/, f);
  }
});
t('jede Seite verlinkt Impressum und Datenschutz', () => {
  for (const f of pages) {
    const s = read(f);
    assert.match(s, /href="impressum\.html"/, f);
    assert.match(s, /href="datenschutz\.html"/, f);
  }
});
t('alle Preisangaben sind als geplant markiert', () => {
  for (const f of ['index.html', 'checkout.html']) {
    const s = read(f);
    const prices = s.match(/\d+,\d\d €[^<"]*/g) || [];
    const priceish = prices.filter((p) => /Monat|für immer|^0/.test(p));
    for (const p of priceish) assert.match(p, /geplant/, `${f}: ${p}`);
  }
  const amounts = read('index.html').match(/<div class="amount">.*?<\/div>/g) || [];
  assert.strictEqual(amounts.length, 3);
  for (const a of amounts) assert.match(a, /\(geplant\)/, a);
});
t('keine erfundenen Claims', () => {
  const banned = [/Beliebt/, /für immer/, /monatlich kündbar/i, /Minimaler Ausgleich/, /so wenigen Überweisungen wie möglich/, /Kein Server/];
  for (const f of [...pages, 'README.md']) {
    const s = read(f);
    for (const b of banned) assert.ok(!b.test(s), `${f} enthält ${b}`);
  }
});

console.log(`\n${n} Tests bestanden.`);
