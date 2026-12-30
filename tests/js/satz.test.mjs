// Fälligkeit, Erinnerung und Wiederholung aus dem getippten Satz (frontend-src/kern/satz.js), im Eingabefeld und beim
// Schnell-Hinzufügen. Die Uhr steht auf Mittwoch, 6. Januar 2027, 10 Uhr.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const jetzt = new Date(2027, 0, 6, 10, 0).getTime();
class Uhr extends Date { constructor(...a) { if (a.length) super(...a); else super(jetzt); } }
const fueSatz = new Function('Date', `${readFileSync(new URL('../../frontend-src/kern/satz.js', import.meta.url), 'utf8')}; return fueSatz;`)(Uhr);
const lies = (text, de, wahl) => { const { n, d, r, rr } = fueSatz(text, de, wahl); return [n, d.slice(2), r.slice(11, 16), ...(rr ? [rr] : [])]; };
const alle = (de, faelle) => faelle.forEach(([text, ...soll]) => assert.deepEqual(lies(text, de), soll, text));
const w = (n, ...tage) => ({ u: 'w', n, w: tage });

test('Deutsch: Datum und Uhrzeit kommen aus dem Titel heraus', () => alle(true, [
  ['Paket abholen morgen', 'Paket abholen', '27-01-07', ''],
  ['Steuer übermorgen um 9 Uhr', 'Steuer', '27-01-08', '09:00'],
  ['Zahnarzt morgen 9:30', 'Zahnarzt', '27-01-07', '09:30'],
  ['Zahnarzt morgen um 9', 'Zahnarzt', '27-01-07', '09:00'],
  ['Oma um halb 11 anrufen', 'Oma anrufen', '27-01-06', '10:30'],
  ['Tee um 4', 'Tee', '27-01-06', '16:00'],
  ['Paket morgen früh', 'Paket', '27-01-07', '08:00'],
  ['Tanken Freitagabend', 'Tanken', '27-01-08', '19:00'],
  ['Brötchen heute früh', 'Brötchen', '27-01-06', ''], // 8 Uhr ist vorbei
  ['Arzt nächsten Dienstag', 'Arzt', '27-01-12', ''],
  ['Bericht bis Freitag abgeben', 'Bericht abgeben', '27-01-08', ''],
  ['Reifen in 3 Tagen', 'Reifen', '27-01-09', ''],
  ['Blumen in zwei Wochen', 'Blumen', '27-01-20', ''],
  ['Kuchen in einer Stunde rausholen', 'Kuchen rausholen', '27-01-06', '11:00'],
  ['Steuer nächste Woche', 'Steuer', '27-01-11', ''],
  ['Rasen am Wochenende', 'Rasen', '27-01-09', ''],
  ['Miete am Monatsende', 'Miete', '27-01-31', ''],
  ['Steuer 15. Januar', 'Steuer', '27-01-15', ''],
  ['Steuer 3.1.', 'Steuer', '28-01-03', ''],
  ['Arzt am Freitag, 15. Januar 14 Uhr', 'Arzt', '27-01-15', '14:00'],
  ['morgen Abend um 8 Uhr Kino', 'Kino', '27-01-07', '20:00'],
  ['Freitagabend um 20 Uhr Kino', 'Kino', '27-01-08', '20:00'],
  ['morgen um 12 Uhr Mittag essen', 'Mittag essen', '27-01-07', '12:00'],
  ['Kino Fr 20:15', 'Kino', '27-01-08', '20:15'],
]));

test('Deutsch: Wiederholung', () => alle(true, [
  ['Müll rausbringen jeden Montag', 'Müll rausbringen', '27-01-11', '', w(1, 1)],
  ['Sport jeden Mittwoch 9 Uhr', 'Sport', '27-01-13', '09:00', w(1, 3)], // heute, aber 9 Uhr ist vorbei
  ['Sport jeden Montag und Donnerstag um 18 Uhr', 'Sport', '27-01-07', '18:00', w(1, 1, 4)],
  ['jeden zweiten Freitag Papier', 'Papier', '27-01-08', '', w(2, 5)],
  ['montags Müll', 'Müll', '27-01-11', '', w(1, 1)],
  ['werktags Brotdose', 'Brotdose', '27-01-06', '', w(1, 1, 2, 3, 4, 5)],
  ['Pflanzen gießen alle 3 Tage', 'Pflanzen gießen', '27-01-06', '', { u: 'd', n: 3 }],
  ['Tabletten jeden Abend', 'Tabletten', '27-01-06', '19:00', { u: 'd', n: 1 }],
  ['jeden Morgen Tabletten', 'Tabletten', '27-01-07', '08:00', { u: 'd', n: 1 }], // heute ist 8 Uhr vorbei
  ['jeden Morgen um 7 Uhr Tabletten', 'Tabletten', '27-01-07', '07:00', { u: 'd', n: 1 }],
  ['jeden Abend um 20 Uhr Tabletten', 'Tabletten', '27-01-06', '20:00', { u: 'd', n: 1 }],
  ['Miete am 1. jeden Monats', 'Miete', '27-02-01', '', { u: 'm', n: 1, t: 1 }],
  ['Geburtstag Anna jährlich 3.5.', 'Geburtstag Anna', '27-05-03', '', { u: 'y', n: 1, t: 3 }],
]));

test('Was zum Titel gehört, bleibt stehen', () => {
  ['Morgenmantel waschen', 'Film Guten Morgen Deutschland ansehen', 'Karten für Samstag kaufen', 'Montag und Mittwoch kochen', 'Version 15.1 installieren',
    'Preis um 5 Euro senken', 'Tomaten 1:3 mischen', 'Test 45.13.', 'Rasen jeden ersten Montag im Monat', 'So schnell wie möglich', 'Mein Tag planen', 'Montag'].forEach((t) => assert.deepEqual(lies(t, true), [t, '', ''], t));
  ['Good Morning America', 'tickets for Saturday', 'Write weekly report', '1/2 cup sugar', 'May I ask', 'sit in the sun'].forEach((t) => assert.deepEqual(lies(t, false), [t, '', ''], t));
});

test('Englisch', () => alle(false, [
  ['pick up parcel tomorrow at 2pm', 'pick up parcel', '27-01-07', '14:00'],
  ['cinema tomorrow evening at 8', 'cinema', '27-01-07', '20:00'],
  ['call mom in 3 days', 'call mom', '27-01-09', ''],
  ['taxes Jan 15', 'taxes', '27-01-15', ''],
  ['bill 1/15', 'bill', '27-01-15', ''],
  ['report next week', 'report', '27-01-11', ''],
  ['dinner friday night', 'dinner', '27-01-08', '20:00'],
  ['by Friday finish deck', 'finish deck', '27-01-08', ''],
  ['Trash every Monday', 'Trash', '27-01-11', '', w(1, 1)],
  ['gym every monday and thursday at 6pm', 'gym', '27-01-07', '18:00', w(1, 1, 4)],
  ['water plants every other day', 'water plants', '27-01-06', '', { u: 'd', n: 2 }],
  ['rent every 1st', 'rent', '27-02-01', '', { u: 'm', n: 1, t: 1 }],
]));

test('Abgewähltes geht zurück in den Titel, Wiederholung nur mit passender Integration', () => {
  assert.deepEqual(lies('Paket morgen früh', true, { ohne: ['früh'] }), ['Paket früh', '27-01-07', '']);
  assert.deepEqual(lies('Müll jeden Montag', true, { ohne: ['jeden montag'] }), ['Müll jeden Montag', '', '']);
  assert.deepEqual(lies('Müll jeden Montag', true, { wdh: false }), ['Müll jeden Montag', '', '']);
  assert.deepEqual(fueSatz('Müll jeden Montag 18 Uhr', true).teile, [{ art: 'wdh', text: 'jeden Montag' }, { art: 'zeit', text: '18 Uhr' }]);
});
