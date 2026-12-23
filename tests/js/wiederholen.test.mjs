// Wiederkehrende Aufgaben: Rechnen (fueWdhRechnen in frontend-src/aufgaben/wiederholen.js), dieselben Fälle wie tests/test_recurring.py
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lies = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const src = lies('../../frontend-src/aufgaben/wiederholen.js');
const teil = src.slice(src.indexOf('// <fueWdhRechnen>'), src.indexOf('// </fueWdhRechnen>'));
const { fueWdhNaechster, fueWdhSetzen, fueWdhFaellig, fueWdhErinnerung } = new Function(`${teil}; return { fueWdhNaechster, fueWdhSetzen, fueWdhFaellig, fueWdhErinnerung };`)();

test('Nächster Termin wie in der Integration', () => {
  for (const f of JSON.parse(lies('../fixtures/rhythm.json'))) assert.equal(fueWdhNaechster(f.rr, f.plan, f.due, f.done), f.next, f.why);
});

test('Ohne Fälligkeit beginnt es heute, bei Wochentagen am nächsten passenden', () => {
  const m = { d: '', r: '' }; fueWdhSetzen(m, { u: 'd', n: 1 }, '2026-12-26'); assert.equal(m.d, '2026-12-26');
  const w = { d: '', r: '' }; fueWdhSetzen(w, { u: 'w', n: 1, w: [1, 2, 3, 4, 5] }, '2026-12-26'); assert.equal(w.d, '2026-12-28');
  fueWdhFaellig(w, ''); assert.deepEqual(w, { d: '', r: '' });
});

test('Fälligkeit ändern: die erste nimmt den Rhythmus mit, eine spätere wird nur verschoben', () => {
  const m = { d: '2026-12-23', r: '2026-12-22T19:00:00', rr: { u: 'w', n: 1, w: [3] } }; fueWdhErinnerung(m);
  assert.deepEqual(m.rz, [-1, '19:00']);
  fueWdhFaellig(m, '2026-12-24'); assert.deepEqual([m.rr.w, m.rz], [[4], [-2, '19:00']]);
  const s = { d: '2026-12-23', rd: '2026-12-23', r: '2026-12-23T08:00:00', rz: [0, '08:00'], rr: { u: 'w', n: 1, w: [3] } };
  fueWdhFaellig(s, '2026-12-24'); assert.deepEqual([s.d, s.rr.w, s.rz], ['2026-12-24', [3], [0, '08:00']]);
});
