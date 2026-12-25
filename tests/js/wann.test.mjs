// Fälligkeit verschieben, die Erinnerung geht mit (fueWannRechnen in frontend-src/aufgaben/wann.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const teil = (datei, name) => { const s = readFileSync(new URL(`../../frontend-src/aufgaben/${datei}`, import.meta.url), 'utf8'); return s.slice(s.indexOf(`// <${name}>`), s.indexOf(`// </${name}>`)); };
const { fueWannTag, fueWannOffen, fueWannZeiten } = new Function(`${teil('wiederholen.js', 'fueWdhRechnen')}${teil('wann.js', 'fueWannRechnen')}; return { fueWannTag, fueWannOffen, fueWannZeiten };`)();
const jetzt = '2026-12-28T10:05:59'; const nach = (m, d, r) => { fueWannTag(m, d, jetzt, r); return m; };

test('Die Erinnerung geht um gleich viele Tage mit und kommt auch, wenn sie schon da war', () => {
  assert.deepEqual(nach({ d: '2026-12-28', r: '2026-12-27T19:00:00', rn: 1 }, '2026-12-31'), { d: '2026-12-31', r: '2026-12-30T19:00:00', rn: 0 });
  assert.deepEqual(nach({ d: '2027-03-27', r: '2027-03-27T08:00:00', rn: 0 }, '2027-03-29'), { d: '2027-03-29', r: '2027-03-29T08:00:00', rn: 0 }); // Sommerzeit
});

test('Ginge eine Erinnerung verloren, wird gefragt, und die Antwort gilt', () => {
  const m = () => ({ d: '2026-12-29', r: '2026-12-29T09:00:00', rn: 0 });
  assert.equal(fueWannOffen(m(), '2026-12-28', jetzt), 'vorbei'); assert.equal(fueWannOffen(m(), '2026-12-30', jetzt), ''); assert.equal(fueWannOffen(m(), '', jetzt), 'ohne');
  assert.equal(fueWannOffen({ d: '2026-12-27', r: '2026-12-27T09:00:00', rn: 1 }, '2026-12-28', jetzt), 'vorbei'); // überfällig auf heute, 9 Uhr ist vorbei
  assert.deepEqual(nach(m(), '2026-12-28', '2026-12-28T18:00:00'), { d: '2026-12-28', r: '2026-12-28T18:00:00', rn: 0 });
  assert.equal(nach(m(), '2026-12-28', '').r, '');
  assert.deepEqual(nach({ ...m(), rr: { u: 'd', n: 1 }, rz: [0, '09:00'] }, '', '2026-12-29T09:00:00'), { d: '', r: '2026-12-29T09:00:00', rn: 0 });
});

test('War sie schon da, geht nichts verloren und es kommt keine Frage', () => {
  const m = { d: '2026-12-30', r: '2026-12-28T09:00:00', rn: 1 };
  assert.equal(fueWannOffen(m, '2026-12-29', jetzt), ''); assert.equal(fueWannOffen(m, '', jetzt), '');
  assert.deepEqual(nach({ ...m }, '2026-12-29'), { d: '2026-12-29', r: '2026-12-28T09:00:00', rn: 1 });
  assert.deepEqual(nach({ ...m }, ''), { d: '', r: '', rn: 0 });
});

test('Derselbe Tag oder vorher keiner: Die Erinnerung bleibt, wie sie ist', () => {
  assert.deepEqual(nach({ d: '2026-12-28', r: '2026-12-28T09:00:00', rn: 1 }, '2026-12-28'), { d: '2026-12-28', r: '2026-12-28T09:00:00', rn: 1 });
  assert.equal(nach({ d: '', r: '2026-12-30T09:00:00', rn: 0 }, '2027-01-02').r, '2026-12-30T09:00:00');
});

test('Reihe: Einmal verschoben, erinnern die nächsten wieder wie vorher', () => {
  const rr = { u: 'w', n: 1, w: [1] };
  const m = nach({ d: '2026-12-28', rd: '2026-12-28', r: '2026-12-28T19:00:00', rn: 0, rr, rz: [0, '19:00'] }, '2026-12-30');
  assert.deepEqual([m.r, m.rz, m.rr.w], ['2026-12-30T19:00:00', [0, '19:00'], [1]]);
  const vorbei = nach({ d: '2026-12-29', r: '2026-12-29T09:00:00', rn: 0, rr: { u: 'd', n: 1 }, rz: [0, '09:00'] }, '2026-12-28', '2026-12-28T18:00:00');
  assert.deepEqual([vorbei.r, vorbei.rz], ['2026-12-28T18:00:00', [0, '09:00']]);
});

test('Zeiten zum Antippen: ist alles vorbei, gibt es „In 1 Stunde“', () => {
  const uhr = (d, j) => { const { stunde, zeiten } = fueWannZeiten(d, j); return [stunde, ...zeiten.map((r) => r.slice(11, 16))]; };
  assert.deepEqual(uhr('2026-12-29', jetzt), ['', '09:00', '12:00', '18:00']); assert.deepEqual(uhr('2026-12-28', jetzt), ['', '11:00', '12:00', '18:00']);
  assert.deepEqual(uhr('2026-12-28', '2026-12-28T20:10:59'), ['2026-12-28T21:10:00', '21:00', '22:00']); assert.deepEqual(uhr('2026-12-28', '2026-12-28T23:10:59'), ['2026-12-29T00:10:00']);
  assert.deepEqual(uhr('2026-12-27', jetzt), ['2026-12-28T11:05:00']); // überfällig
});
