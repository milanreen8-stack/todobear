// Sortieren der Aufgaben (fueSortieren, fueSeit in frontend-src/aufgaben/sortieren.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../frontend-src/aufgaben/sortieren.js', import.meta.url), 'utf8');
const teil = src.slice(src.indexOf('// <fueSortieren>'), src.indexOf('// </fueSortieren>'));
const { fueSortieren, fueSeit } = new Function(`${teil}; return { fueSortieren, fueSeit };`)();

const auf = (n, o = {}) => ({ n, m: { d: '', c: '', sub: [], ...o } });
const namen = (l, art, dreh) => fueSortieren(l, art, dreh).map((x) => x.n).join('');

test('Fälligkeit: ohne Datum in beiden Richtungen am Ende, Gleiche behalten ihre Reihenfolge', () => {
  const l = [auf('a'), auf('b', { d: '2027-01-03' }), auf('c', { d: '2026-12-25' }), auf('d', { d: '2026-12-25' }), auf('e')];
  assert.equal(namen(l, 'd', 0), 'cdbae');
  assert.equal(namen(l, 'd', 1), 'bcdae');
  assert.equal(l.map((x) => x.n).join(''), 'abcde'); // die Vorlage bleibt, wie sie ist
});

test('Hinzugefügt: Zeiten in UTC und in Ortszeit gemischt', () => {
  const l = [auf('a', { c: '2026-12-20T09:30:00.000Z' }), auf('b', { c: '2026-12-20T10:00:00+01:00' }), auf('c'), auf('d', { c: '2026-12-21T08:00:00.000Z' })];
  assert.equal(namen(l, 'c', 0), 'dabc');
  assert.equal(namen(l, 'c', 1), 'badc');
});

test('Unteraufgaben: offene zählen, alle erledigt ist null offen, ohne Unteraufgaben am Ende', () => {
  const l = [auf('a'), auf('b', { sub: [['x', 1], ['y', 0]] }), auf('c', { sub: [['x', 0], ['y', 0]] }), auf('d', { sub: [['x', 1]] })];
  assert.equal(namen(l, 'sub', 0), 'cbda');
  assert.equal(namen(l, 'sub', 1), 'dbca');
});

test('Priorität: dringend, wichtig, hat Zeit, ohne Priorität am Ende', () => {
  const l = [auf('a'), auf('b', { pr: 3 }), auf('c', { pr: 1 }), auf('d', { pr: 2 }), auf('e', { pr: 1 })];
  assert.equal(namen(l, 'pr', 0), 'cedba');
  assert.equal(namen(l, 'pr', 1), 'bdcea');
});

test('Liegedauer in Kalendertagen', () => {
  const jetzt = new Date(2026, 11, 23, 0, 30);
  assert.equal(fueSeit(new Date(2026, 11, 23, 0, 5).toISOString(), jetzt), 'heute neu');
  assert.equal(fueSeit(new Date(2026, 11, 22, 23, 50).toISOString(), jetzt), 'seit gestern');
  assert.equal(fueSeit(new Date(2026, 10, 30, 12, 0).toISOString(), jetzt), 'seit 23 Tagen');
  assert.equal(fueSeit('', jetzt), '');
});
