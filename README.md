# WG-Kasse – WG-Ausgaben fair teilen

WG-Kasse: Gemeinsame Ausgaben in der WG erfassen, gleich oder individuell aufteilen und mit möglichst wenigen Überweisungen ausgleichen. Läuft im Browser, ohne Anmeldung.

**Live:** https://ac-mad.github.io/wg-kasse/ · **App:** [app.html](https://ac-mad.github.io/wg-kasse/app.html) · **Demo-Checkout:** [checkout.html](https://ac-mad.github.io/wg-kasse/checkout.html)

## Funktionen

- **Mitglieder in Sekunden** – Namen eintragen, fertig. Keine Registrierung, keine E-Mail-Adressen nötig.
- **Gleich oder individuell** – Ausgaben gleichmäßig auf ausgewählte Personen verteilen oder exakte Einzelbeträge festlegen – centgenau.
- **Salden auf einen Blick** – Sieh sofort, wer im Plus und wer im Minus ist und wie viel jede Person bezahlt hat.
- **Minimaler Ausgleich** – Der Ausgleichsplan reduziert die Zahl der Überweisungen. Bezahlte Ausgleiche lassen sich mit einem Klick verbuchen.
- **Export & Druck** – CSV für Excel/LibreOffice, druckbare Zusammenfassung (auch als PDF) und JSON-Backup.
- **Lokal & privat** – Alle Daten bleiben im localStorage deines Browsers. Kein Server, kein Tracking.

## Preise

| Tarif | Preis | Enthalten |
|---|---|---|
| **Free** | 0 € für immer | Bis zu 4 Mitglieder · Gleiche & individuelle Aufteilung · Salden & Ausgleichsplan · Lokale Speicherung |
| **Pro** | 2,99 € / Monat | Unbegrenzte Mitglieder · CSV-Export & Druckansicht · JSON-Backup & Wiederherstellung · Mehrere Kassen (geplant) |
| **WG-Flat** | 4,99 € / Monat pro WG | Alles aus Pro · Für alle Mitglieder einer WG · Gemeinsame Kassen (geplant) · Priorisierter Support (geplant) |

> Der Checkout (`checkout.html`) ist ein **klar gekennzeichneter Demo-Checkout**: Tarifauswahl + Demo-Erfolgsseite, **keine echte Zahlung, keine Karten- oder Personendatenfelder**. Der gewählte Demo-Tarif wird nur im localStorage gespeichert. In der Demo sind alle Funktionen freigeschaltet; mit „(geplant)“ markierte Punkte sind noch nicht umgesetzt.

## Nutzung

1. **Mitglieder anlegen** – Trage alle Mitbewohner:innen ein.
2. **Ausgaben erfassen** – Betrag, wer bezahlt hat und wie geteilt wird.
3. **Ausgleichen** – WG-Kasse zeigt, wer wem überweist – fertig.


## Screenshots

![app](docs/app.png)
![checkout](docs/checkout.png)
![landing](docs/landing.png)
![mobile](docs/mobile.png)

## Technik

- Vanilla HTML/CSS/JS, keine Abhängigkeiten, kein Build-Schritt, kein Backend
- Daten ausschließlich im `localStorage` des Browsers (JSON-Backup/Export möglich)
- Mobil-optimiert, Tastaturbedienung, sichtbarer Fokus, ARIA-Labels, Skip-Link
- Deutsche Oberfläche

| Datei | Zweck |
|---|---|
| `index.html` | Landingpage (Hero, Funktionen, Preise, FAQ) |
| `app.html`, `app.js` | Die App |
| `logic.js` | Reine Rechen-/Bewertungslogik (Browser + Node) |
| `checkout.html` | Demo-Checkout |
| `tests/logic.test.js` | Unit-Tests der Logik |

### Lokal starten & testen

```bash
python3 -m http.server 8000
```

```bash
node tests/logic.test.js
```

## Rechtliches

- Impressum: [PLATZHALTER]
- Alle Beispieldaten sind fiktiv. Es gibt keine echten Kund:innen, Bewertungen oder Ergebnisse.

## Lizenz

© 2026 AC-MAD. **Alle Rechte vorbehalten.** Siehe [LICENSE](LICENSE). Der Quellcode ist einsehbar, aber nicht zur Nutzung, Vervielfältigung oder Weiterverbreitung freigegeben.
