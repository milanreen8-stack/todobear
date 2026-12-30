// Vergleich der Aufgabensuche (frontend-src/aufgaben/suche.js): Wortreihenfolge, Umlaute, Tippfehler, Ausschnitt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../frontend-src/aufgaben/suche.js', import.meta.url), 'utf8');
const S = new Function(`${src}; return { frage: fueSuchFrage, worte: fueSuchWorte, pruefen: fueSuchPruefen };`)();
const suche = (eingabe, titel, notiz = '', pdf = '') => S.pruefen(S.worte(S.frage(eingabe)), [{ titel: true, texte: [{ t: titel }] }, { art: 'Notiz', texte: notiz ? [{ t: notiz }] : [] }, { art: 'PDF', texte: pdf ? [{ t: pdf, genau: true }] : [] }]);
const art = (eingabe, titel, ...mehr) => { const e = suche(eingabe, titel, ...mehr); return e ? (e.genau ? 'genau' : 'ähnlich') : null; };
const text = (teile) => teile.map(([t, an]) => (an ? `[${t}]` : t)).join('');

test('Reihenfolge egal, jedes Wort muss vorkommen, auch verteilt auf Titel und Notiz', () => {
  assert.equal(text(suche('zahnarzt rechnung', 'Rechnung vom Zahnarzt prüfen').titel), '[Rechnung] vom [Zahnarzt] prüfen');
  const e = suche('zahnarzt 124', 'Zahnarzt anrufen', 'Betrag 124,50 Euro'); assert.equal(text(e.titel), '[Zahnarzt] anrufen'); assert.deepEqual(e.funde.map((f) => text(f.teile)), ['Betrag [124],50 Euro']);
  assert.equal(art('zahnarzt garage', 'Rechnung vom Zahnarzt prüfen'), null);
  assert.deepEqual(suche('zahnarzt', 'Zahnarzt', 'Zahnarzt in Fürth').funde, [], 'steht im Titel: keine Zeile darunter');
});

test('Umlaute, Akzente und ß in jeder Schreibweise, auch zerlegt (Dateien vom Mac)', () => {
  for (const q of ['müll', 'muell', 'mull', 'MÜLL', 'mu\u0308ll']) for (const t of ['Müll', 'Muell', 'Mu\u0308ll']) if (q !== 'mull' || t !== 'Muell') assert.equal(art(q, `${t} rausbringen`), 'genau', `${q} in ${t}`);
  for (const [q, t] of [['strasse', 'Straße'], ['straße', 'Strasse kehren'], ['cafe', 'Café'], ['neue', 'Neue Reifen'], ['quer', 'Querflöte'], ['fluesse', 'Flüße']]) assert.equal(art(q, t), 'genau', `${q} in ${t}`);
  assert.equal(art('c++ (neu)', 'C++ lernen (neu)'), 'genau'); assert.equal(art('.*', 'Müll'), null);
});

test('Tippfehler: ähnlich statt genau, in PDFs nicht', () => {
  for (const [q, t] of [['rechnugn', 'Rechnung zahlen'], ['rechung', 'Rechnung zahlen'], ['zahnartz', 'Zahnarzt'], ['zanarzt', 'Zahnarzt'], ['mulleimr', 'Mülleimer'], ['millch', 'Milch'], ['rechnugn', 'Stromrechnung zahlen'], ['garge', 'Garage ausmessen'], ['steuererklarng', 'Steuererklärung abgeben'], ['zahnartz rechnung', 'Rechnung vom Zahnarzt']]) assert.equal(art(q, t), 'ähnlich', `${q} in ${t}`);
  assert.equal(text(suche('rechnugn', 'Rechnung zahlen').titel), '[Rechnung] zahlen');
  for (const [q, t] of [['haus', 'Maus füttern'], ['haus', 'Müll raus'], ['rad', 'Rat holen'], ['4711', 'Nummer 4712'], ['zaun', 'Zahnarzt'], ['garten', 'Karte kaufen']]) assert.equal(art(q, t), null, `${q} in ${t}`);
  assert.equal(art('rechnugn', 'Steuer', '', 'Rechnung'), null); assert.equal(art('rechnung', 'Steuer', '', 'Rechnung'), 'genau');
});

test('Ausschnitt: beginnt weit hinten am Wortanfang, der Treffer bleibt sichtbar', () => {
  const aus = (q, n) => text(suche(q, 'x', n).funde[0].teile);
  assert.equal(aus('rechnung', 'Der Monteur war am 3.12. da,\nRechnung liegt im Ordner'), '…am 3.12. da, [Rechnung] liegt im Ordner');
  assert.equal(aus('garagentor', 'Scan_2026-11-04_Handwerker_Garagentor.png'), '…1-04_Handwerker_[Garagentor].png');
  assert.equal(aus('rechnung', 'Rechnung Kita.pdf'), '[Rechnung] Kita.pdf');
});
