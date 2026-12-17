// Ausführen: node tests/logic.test.js
const assert = require('assert');
const L = require('../logic.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };

t('parseEuro', () => {
  assert.strictEqual(L.parseEuro('12,50'), 1250);
  assert.strictEqual(L.parseEuro('12.5'), 1250);
  assert.strictEqual(L.parseEuro('1.234,56 €'), 123456);
  assert.ok(isNaN(L.parseEuro('abc')));
  assert.ok(isNaN(L.parseEuro('1,234')));
});
t('formatEuro', () => {
  assert.strictEqual(L.formatEuro(123456), '1.234,56 €');
  assert.strictEqual(L.formatEuro(-5), '−0,05 €');
});
t('splitEqual verteilt Rest-Cent', () => {
  const s = L.splitEqual(1000, ['a', 'b', 'c']);
  assert.deepStrictEqual(s, { a: 334, b: 333, c: 333 });
});
t('validateExpense', () => {
  const ids = ['a', 'b'];
  assert.strictEqual(L.validateExpense({ desc: 'x', amount: 100, payerId: 'a', mode: 'equal', participants: ['a'] }, ids), null);
  assert.ok(L.validateExpense({ desc: '', amount: 100, payerId: 'a', mode: 'equal', participants: ['a'] }, ids));
  assert.ok(L.validateExpense({ desc: 'x', amount: 100, payerId: 'a', mode: 'custom', shares: { a: 50, b: 40 } }, ids));
  assert.strictEqual(L.validateExpense({ desc: 'x', amount: 100, payerId: 'a', mode: 'custom', shares: { a: 60, b: 40 } }, ids), null);
});
const state = { members: [{ id: 'a', name: 'Alex' }, { id: 's', name: 'Sam' }, { id: 'r', name: 'Robin' }], expenses: [
  { type: 'expense', desc: 'Einkauf', amount: 8460, payerId: 'a', date: '2026-12-01', mode: 'equal', participants: ['a', 's', 'r'] },
  { type: 'expense', desc: 'Internet', amount: 3999, payerId: 's', date: '2026-12-02', mode: 'equal', participants: ['a', 's', 'r'] },
  { type: 'expense', desc: 'Pizza', amount: 4200, payerId: 'r', date: '2026-12-03', mode: 'custom', shares: { a: 1200, s: 1800, r: 1200 } }
] };
t('balances summieren zu 0', () => {
  const b = L.balances(state);
  assert.deepStrictEqual(b, { a: 3107, s: -1954, r: -1153 });
  assert.strictEqual(Object.values(b).reduce((x, y) => x + y, 0), 0);
});
t('settle gleicht exakt aus', () => {
  const tx = L.settle(L.balances(state));
  assert.deepStrictEqual(tx, [{ from: 's', to: 'a', amount: 1954 }, { from: 'r', to: 'a', amount: 1153 }]);
});
t('Ausgleichszahlung führt zu Saldo 0', () => {
  const st = JSON.parse(JSON.stringify(state));
  L.settle(L.balances(st)).forEach(x => st.expenses.push({ type: 'payment', amount: x.amount, payerId: x.from, toId: x.to, date: '2026-12-04' }));
  assert.ok(Object.values(L.balances(st)).every(v => v === 0));
  assert.strictEqual(L.settle(L.balances(st)).length, 0);
});
t('settle bei vielen Personen: Summe stimmt', () => {
  const bal = { a: 500, b: -200, c: -300, d: 1000, e: -1000 };
  const tx = L.settle(bal);
  const after = { ...bal }; tx.forEach(x => { after[x.from] += x.amount; after[x.to] -= x.amount; });
  assert.ok(Object.values(after).every(v => v === 0));
  assert.ok(tx.length <= 4);
});
t('CSV', () => {
  const csv = L.toCSV(state);
  assert.ok(csv.startsWith('Datum;Typ;'));
  assert.ok(csv.includes('84,60'));
  assert.strictEqual(csv.split('\r\n').length, 4);
});
console.log(`\n${n} Tests bestanden.`);
