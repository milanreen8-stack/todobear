// Fundstelle der Aufgabensuche (fueFundstelle in frontend-src/aufgaben/suche.js): Notiz, Schritt oder Dateiname unter dem Titel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../frontend-src/aufgaben/suche.js', import.meta.url), 'utf8');
const teil = src.slice(src.indexOf('// <fueFundstelle>'), src.indexOf('// </fueFundstelle>'));
const fueFundstelle = new Function(`${teil}; return fueFundstelle;`)();

test('Treffer im Dateinamen, Groß- und Kleinschreibung egal', () => {
  assert.deepEqual(fueFundstelle('Rechnung Kita.pdf', 'rechnung'), ['', 'Rechnung', ' Kita.pdf']);
  assert.equal(fueFundstelle('Foto.jpg', 'rechnung'), null);
  assert.equal(fueFundstelle(undefined, 'a'), null);
});

test('zerlegte Umlaute (Dateien vom Mac) werden gefunden', () => {
  assert.deepEqual(fueFundstelle('U\u0308bersicht.pdf', 'über'), ['', 'Über', 'sicht.pdf']);
});

test('weit hinten: Ausschnitt beginnt am Wortanfang, der Treffer bleibt sichtbar', () => {
  assert.deepEqual(fueFundstelle('Der Monteur war am 3.12. da,\nRechnung liegt im Ordner', 'rechnung'), ['…am 3.12. da, ', 'Rechnung', ' liegt im Ordner']);
  assert.deepEqual(fueFundstelle('Scan_2026-11-04_Handwerker_Garagentor.png', 'garagentor'), ['…1-04_Handwerker_', 'Garagentor', '.png']);
});
