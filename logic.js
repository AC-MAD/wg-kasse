/* WG-Kasse – reine Rechenlogik (Browser + Node). Beträge intern in Cent (Integer). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WGLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** "12,50" / "12.5" / "1.234,56" → 1250 Cent; ungültig → NaN */
  function parseEuro(str) {
    if (typeof str === 'number') return Math.round(str * 100);
    var s = String(str || '').trim().replace(/\s|€/g, '');
    if (!s) return NaN;
    if (s.indexOf(',') !== -1) s = s.replace(/\./g, '').replace(',', '.');
    if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return NaN;
    return Math.round(parseFloat(s) * 100);
  }

  function formatEuro(cents) {
    var neg = cents < 0; var v = Math.abs(cents);
    var euros = Math.floor(v / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    var c = String(v % 100).padStart(2, '0');
    return (neg ? '−' : '') + euros + ',' + c + ' €';
  }

  /** Gleichmäßig aufteilen; Rest-Cent gehen der Reihe nach an die ersten Teilnehmer. */
  function splitEqual(amount, ids) {
    var out = {};
    if (!ids.length) return out;
    var base = Math.floor(amount / ids.length);
    var rest = amount - base * ids.length;
    ids.forEach(function (id, i) { out[id] = base + (i < rest ? 1 : 0); });
    return out;
  }

  /** Anteile einer Ausgabe ermitteln: {memberId: cents} */
  function sharesOf(exp) {
    if (exp.mode === 'custom') {
      var out = {};
      Object.keys(exp.shares || {}).forEach(function (k) { if (exp.shares[k] > 0) out[k] = exp.shares[k]; });
      return out;
    }
    return splitEqual(exp.amount, exp.participants || []);
  }

  /** Prüft eine Ausgabe; liefert Fehlertext oder null. */
  function validateExpense(exp, memberIds) {
    if (!exp.desc || !String(exp.desc).trim()) return 'Bitte eine Beschreibung angeben.';
    if (!Number.isInteger(exp.amount) || exp.amount <= 0) return 'Bitte einen gültigen Betrag größer 0 angeben.';
    if (memberIds.indexOf(exp.payerId) === -1) return 'Bitte auswählen, wer bezahlt hat.';
    if (exp.mode === 'custom') {
      var sum = 0, any = false;
      for (var k in exp.shares) {
        var v = exp.shares[k];
        if (!Number.isInteger(v) || v < 0) return 'Individuelle Anteile müssen gültige Beträge sein.';
        if (memberIds.indexOf(k) === -1) return 'Unbekanntes Mitglied in den Anteilen.';
        if (v > 0) any = true; sum += v;
      }
      if (!any) return 'Mindestens ein Anteil muss größer 0 sein.';
      if (sum !== exp.amount) return 'Die Anteile (' + formatEuro(sum) + ') müssen den Betrag (' + formatEuro(exp.amount) + ') ergeben.';
    } else {
      if (!exp.participants || !exp.participants.length) return 'Mindestens eine Person muss beteiligt sein.';
    }
    return null;
  }

  /** Salden: positiv = bekommt Geld, negativ = schuldet Geld. Ausgleichszahlungen (type:'payment') werden berücksichtigt. */
  function balances(state) {
    var b = {};
    state.members.forEach(function (m) { b[m.id] = 0; });
    state.expenses.forEach(function (e) {
      if (e.type === 'payment') {
        b[e.payerId] = (b[e.payerId] || 0) + e.amount;
        b[e.toId] = (b[e.toId] || 0) - e.amount;
        return;
      }
      b[e.payerId] = (b[e.payerId] || 0) + e.amount;
      var sh = sharesOf(e);
      Object.keys(sh).forEach(function (k) { b[k] = (b[k] || 0) - sh[k]; });
    });
    return b;
  }

  /** Minimiert Überweisungen (Greedy: größter Schuldner an größten Gläubiger). */
  function settle(bal) {
    var debt = [], cred = [];
    Object.keys(bal).forEach(function (k) {
      if (bal[k] < 0) debt.push({ id: k, v: -bal[k] });
      else if (bal[k] > 0) cred.push({ id: k, v: bal[k] });
    });
    var tx = [];
    while (debt.length && cred.length) {
      debt.sort(function (a, b) { return b.v - a.v || (a.id < b.id ? -1 : 1); });
      cred.sort(function (a, b) { return b.v - a.v || (a.id < b.id ? -1 : 1); });
      var d = debt[0], c = cred[0], amt = Math.min(d.v, c.v);
      tx.push({ from: d.id, to: c.id, amount: amt });
      d.v -= amt; c.v -= amt;
      if (!d.v) debt.shift();
      if (!c.v) cred.shift();
    }
    return tx;
  }

  function totals(state) {
    var spent = 0, perPayer = {};
    state.expenses.forEach(function (e) {
      if (e.type === 'payment') return;
      spent += e.amount; perPayer[e.payerId] = (perPayer[e.payerId] || 0) + e.amount;
    });
    return { spent: spent, perPayer: perPayer };
  }

  function csvCell(v) { var s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

  /** CSV (Semikolon, Dezimalkomma) für Excel/LibreOffice in DE */
  function toCSV(state) {
    var name = {}; state.members.forEach(function (m) { name[m.id] = m.name; });
    var rows = [['Datum', 'Typ', 'Beschreibung', 'Betrag (EUR)', 'Bezahlt von', 'Aufteilung']];
    state.expenses.forEach(function (e) {
      var amt = (e.amount / 100).toFixed(2).replace('.', ',');
      if (e.type === 'payment') { rows.push([e.date, 'Ausgleich', e.desc || 'Ausgleichszahlung', amt, name[e.payerId], 'an ' + name[e.toId]]); return; }
      var sh = sharesOf(e);
      var parts = Object.keys(sh).map(function (k) { return name[k] + ' ' + (sh[k] / 100).toFixed(2).replace('.', ','); }).join(', ');
      rows.push([e.date, e.mode === 'custom' ? 'Ausgabe (individuell)' : 'Ausgabe (gleich)', e.desc, amt, name[e.payerId], parts]);
    });
    return rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\r\n');
  }

  return { parseEuro: parseEuro, formatEuro: formatEuro, splitEqual: splitEqual, sharesOf: sharesOf,
    validateExpense: validateExpense, balances: balances, settle: settle, totals: totals, toCSV: toCSV };
});
