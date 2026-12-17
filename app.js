(function () {
  'use strict';
  var L = window.WGLogic;
  var KEY = 'wgkasse.v1';
  var $ = function (s) { return document.querySelector(s); };
  var state = load();

  function blank() { return { name: '', members: [], expenses: [] }; }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.members) && Array.isArray(s.expenses)) return s; } catch (e) {}
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Speichern nicht möglich (Speicher voll oder deaktiviert).'); } }
  function uid() { return Math.random().toString(36).slice(2, 10); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nameOf(id) { var m = state.members.find(function (x) { return x.id === id; }); return m ? m.name : '?'; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 2600); }
  function download(name, text, type) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // Plan-Anzeige (Demo)
  try { var p = JSON.parse(localStorage.getItem('wgkasse.plan')); if (p && p.name) $('#plan-pill').textContent = 'Demo-Plan: ' + p.name; } catch (e) {}

  /* ---------- Mitglieder ---------- */
  $('#member-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = $('#member-name'); var n = inp.value.trim();
    if (!n) return;
    if (state.members.some(function (m) { return m.name.toLowerCase() === n.toLowerCase(); })) { toast('„' + n + '“ gibt es schon.'); return; }
    state.members.push({ id: uid(), name: n }); inp.value = ''; save(); render(); inp.focus();
  });
  $('#member-list').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-del]'); if (!b) return;
    var id = b.getAttribute('data-del');
    var used = state.expenses.some(function (x) { return x.payerId === id || x.toId === id || (x.participants || []).indexOf(id) !== -1 || (x.shares && x.shares[id]); });
    if (used) { toast(nameOf(id) + ' ist an Buchungen beteiligt und kann nicht entfernt werden.'); return; }
    state.members = state.members.filter(function (m) { return m.id !== id; }); save(); render();
  });

  /* ---------- Ausgaben ---------- */
  function mode() { return document.querySelector('input[name=mode]:checked').value; }
  function renderSplit() {
    var area = $('#split-area');
    if (!state.members.length) { area.innerHTML = '<p class="empty">Erst Mitglieder hinzufügen.</p>'; return; }
    if (mode() === 'equal') {
      area.innerHTML = '<p style="margin:.1rem 0 .3rem;font-weight:600;font-size:.92rem">Wer ist beteiligt?</p>' + state.members.map(function (m) {
        return '<label style="display:inline-flex;gap:.4rem;margin:.2rem 1rem .2rem 0;font-weight:500"><input type="checkbox" name="part" value="' + m.id + '" checked> ' + esc(m.name) + '</label>';
      }).join('');
    } else {
      area.innerHTML = '<div class="row">' + state.members.map(function (m) {
        return '<div class="field" style="flex:1 1 120px"><label for="sh-' + m.id + '">' + esc(m.name) + ' (€)</label><input id="sh-' + m.id + '" data-share="' + m.id + '" inputmode="decimal" placeholder="0,00"></div>';
      }).join('') + '</div><p class="muted" id="share-sum" style="margin:0"></p>';
    }
  }
  document.querySelectorAll('input[name=mode]').forEach(function (r) { r.addEventListener('change', renderSplit); });
  $('#split-area').addEventListener('input', function () {
    var el = $('#share-sum'); if (!el) return;
    var sum = 0; document.querySelectorAll('[data-share]').forEach(function (i) { var v = L.parseEuro(i.value); if (!isNaN(v)) sum += v; });
    var amt = L.parseEuro($('#exp-amount').value);
    el.textContent = 'Summe Anteile: ' + L.formatEuro(sum) + (isNaN(amt) ? '' : ' von ' + L.formatEuro(amt));
  });

  $('#expense-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var exp = { id: uid(), type: 'expense', desc: $('#exp-desc').value.trim(), amount: L.parseEuro($('#exp-amount').value),
      payerId: $('#exp-payer').value, date: $('#exp-date').value || today(), mode: mode() };
    if (exp.mode === 'equal') {
      exp.participants = Array.prototype.map.call(document.querySelectorAll('input[name=part]:checked'), function (c) { return c.value; });
    } else {
      exp.shares = {}; var bad = false;
      document.querySelectorAll('[data-share]').forEach(function (i) {
        if (!i.value.trim()) return; var v = L.parseEuro(i.value); if (isNaN(v)) bad = true; else exp.shares[i.getAttribute('data-share')] = v;
      });
      if (bad) { $('#exp-error').textContent = 'Ein Anteil ist kein gültiger Betrag.'; return; }
    }
    var err = L.validateExpense(exp, state.members.map(function (m) { return m.id; }));
    $('#exp-error').textContent = err || '';
    if (err) return;
    state.expenses.push(exp); save();
    $('#exp-desc').value = ''; $('#exp-amount').value = '';
    renderSplit(); render(); toast('Ausgabe gespeichert.'); $('#exp-desc').focus();
  });

  $('#expense-table').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-del-exp]'); if (!b) return;
    if (!confirm('Diese Buchung wirklich löschen?')) return;
    var id = b.getAttribute('data-del-exp'); state.expenses = state.expenses.filter(function (x) { return x.id !== id; }); save(); render();
  });

  $('#settle-list').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-pay]'); if (!b) return;
    var d = b.dataset;
    state.expenses.push({ id: uid(), type: 'payment', desc: 'Ausgleichszahlung', amount: parseInt(d.amount, 10), payerId: d.from, toId: d.to, date: today() });
    save(); render(); toast('Als bezahlt markiert.');
  });

  /* ---------- Render ---------- */
  function render() {
    $('#wg-name').value = state.name || '';
    var ml = $('#member-list');
    ml.innerHTML = state.members.length ? state.members.map(function (m) {
      return '<span class="chip">' + esc(m.name) + '<button type="button" data-del="' + m.id + '" aria-label="' + esc(m.name) + ' entfernen">×</button></span>';
    }).join('') : '<p class="empty">Noch keine Mitglieder.</p>';

    var sel = $('#exp-payer'), cur = sel.value;
    sel.innerHTML = state.members.map(function (m) { return '<option value="' + m.id + '">' + esc(m.name) + '</option>'; }).join('');
    if (cur && state.members.some(function (m) { return m.id === cur; })) sel.value = cur;
    if (!$('#exp-date').value) $('#exp-date').value = today();
    if (!$('#split-area').children.length || $('#split-area').dataset.n !== String(state.members.length)) { renderSplit(); $('#split-area').dataset.n = String(state.members.length); }

    var bal = L.balances(state), tot = L.totals(state);
    $('#balance-table').innerHTML = state.members.length ? '<table><thead><tr><th scope="col">Person</th><th scope="col" class="num">Bezahlt</th><th scope="col" class="num">Saldo</th></tr></thead><tbody>' +
      state.members.map(function (m) {
        var v = bal[m.id] || 0;
        return '<tr><td>' + esc(m.name) + '</td><td class="num">' + L.formatEuro(tot.perPayer[m.id] || 0) + '</td><td class="num ' + (v > 0 ? 'pos' : v < 0 ? 'neg' : '') + '">' + (v > 0 ? '+' : '') + L.formatEuro(v) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><th scope="row">Gesamt ausgegeben</th><td class="num" colspan="2"><strong>' + L.formatEuro(tot.spent) + '</strong></td></tr></tfoot></table>' : '<p class="empty">Keine Daten.</p>';

    var tx = L.settle(bal);
    $('#settle-list').innerHTML = tx.length ? '<ul style="list-style:none;padding:0;margin:0">' + tx.map(function (t) {
      return '<li class="card" style="margin-bottom:.5rem;display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap"><span><strong>' + esc(nameOf(t.from)) + '</strong> → <strong>' + esc(nameOf(t.to)) + '</strong>: ' + L.formatEuro(t.amount) + '</span>' +
        '<button class="btn small secondary no-print" type="button" data-pay data-from="' + t.from + '" data-to="' + t.to + '" data-amount="' + t.amount + '">Als bezahlt markieren</button></li>';
    }).join('') + '</ul>' : '<p class="empty">' + (state.expenses.length ? 'Alles ausgeglichen. 🎉' : 'Noch keine Ausgaben.') + '</p>';

    var rows = state.expenses.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    $('#expense-table').innerHTML = rows.length ? '<table><thead><tr><th scope="col">Datum</th><th scope="col">Beschreibung</th><th scope="col">Von</th><th scope="col">Aufteilung</th><th scope="col" class="num">Betrag</th><th scope="col" class="no-print"><span class="sr-only">Aktionen</span></th></tr></thead><tbody>' +
      rows.map(function (e) {
        var split;
        if (e.type === 'payment') split = 'Ausgleich an ' + esc(nameOf(e.toId));
        else { var sh = L.sharesOf(e); split = Object.keys(sh).map(function (k) { return esc(nameOf(k)) + ' ' + L.formatEuro(sh[k]); }).join(', '); }
        return '<tr><td>' + esc(new Date(e.date + 'T00:00').toLocaleDateString('de-DE')) + '</td><td>' + esc(e.desc) + '</td><td>' + esc(nameOf(e.payerId)) + '</td><td class="muted" style="font-size:.86rem">' + split + '</td><td class="num">' + L.formatEuro(e.amount) + '</td><td class="no-print"><button class="btn small danger" type="button" data-del-exp="' + e.id + '" aria-label="Buchung ' + esc(e.desc) + ' löschen">Löschen</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="empty">Noch keine Buchungen.</p>';
  }

  $('#wg-name').addEventListener('change', function () { state.name = this.value.trim(); save(); });

  $('#btn-demo').addEventListener('click', function () {
    if (state.expenses.length && !confirm('Vorhandene Daten durch Beispieldaten ersetzen?')) return;
    var a = uid(), b = uid(), c = uid();
    state = { name: 'Beispiel-WG', members: [{ id: a, name: 'Alex' }, { id: b, name: 'Sam' }, { id: c, name: 'Robin' }], expenses: [
      { id: uid(), type: 'expense', desc: 'Wocheneinkauf', amount: 8460, payerId: a, date: today(), mode: 'equal', participants: [a, b, c] },
      { id: uid(), type: 'expense', desc: 'Internet (Monat)', amount: 3999, payerId: b, date: today(), mode: 'equal', participants: [a, b, c] },
      { id: uid(), type: 'expense', desc: 'Pizza-Abend', amount: 4200, payerId: c, date: today(), mode: 'custom', shares: (function () { var s = {}; s[a] = 1200; s[b] = 1800; s[c] = 1200; return s; })() }
    ] };
    save(); $('#split-area').dataset.n = ''; render(); toast('Beispieldaten geladen (fiktiv).');
  });
  $('#btn-reset').addEventListener('click', function () {
    if (!confirm('Wirklich alle Mitglieder und Buchungen löschen?')) return;
    state = blank(); save(); $('#split-area').dataset.n = ''; render();
  });
  $('#btn-csv').addEventListener('click', function () { download('wg-kasse.csv', '\ufeff' + L.toCSV(state), 'text/csv;charset=utf-8'); });
  $('#btn-json').addEventListener('click', function () { download('wg-kasse-backup.json', JSON.stringify(state, null, 2), 'application/json'); });
  $('#btn-print').addEventListener('click', function () { window.print(); });
  $('#import-json').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () {
      try { var s = JSON.parse(r.result); if (!Array.isArray(s.members) || !Array.isArray(s.expenses)) throw 0; state = s; save(); $('#split-area').dataset.n = ''; render(); toast('Backup geladen.'); }
      catch (e) { toast('Ungültige Backup-Datei.'); }
    };
    r.readAsText(f); this.value = '';
  });

  render();
})();
