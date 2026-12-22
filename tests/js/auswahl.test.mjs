// Mehrfachauswahl (frontend-src/bausteine/auswahl.js): Bereich beim Umschalt-Klick und gesperrte Aufgaben beim gemeinsamen Erledigen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../frontend-src/bausteine/auswahl.js', import.meta.url), 'utf8');
const teil = src.slice(src.indexOf('// <fueAuswahlRechnen>'), src.indexOf('// </fueAuswahlRechnen>'));
const { fueAwBereich, fueAwFrei } = new Function(`${teil}; return { fueAwBereich, fueAwFrei };`)();

test('Bereich in beide Richtungen, ohne sichtbaren Anker nur das Ziel', () => {
  assert.deepEqual(fueAwBereich(['a', 'b', 'c', 'd'], 'b', 'd'), ['b', 'c', 'd']);
  assert.deepEqual(fueAwBereich(['a', 'b', 'c', 'd'], 'd', 'b'), ['b', 'c', 'd']);
  assert.deepEqual(fueAwBereich(['a', 'b'], 'x', 'b'), ['b']);
});

const frei = (nach, wahl, unbekannt = []) => fueAwFrei(wahl, (x) => x, (x) => ({ offen: nach[x] || [], unbekannt: unbekannt.includes(x) ? 1 : 0 }));

test('gesperrte Aufgaben nur zusammen mit ihrem Vorgänger', () => {
  assert.deepEqual(frei({ b: ['a'] }, ['b', 'c']), ['c']);
  assert.deepEqual(frei({ b: ['a'] }, ['b', 'a']), ['b', 'a']);
});

test('eine Kette bricht ganz, wenn ihr Anfang fehlt oder unbekannt ist', () => {
  assert.deepEqual(frei({ b: ['a'], c: ['b'] }, ['c', 'b', 'd']), ['d']);
  assert.deepEqual(frei({ c: ['b'] }, ['b', 'c'], ['b']), []);
});
