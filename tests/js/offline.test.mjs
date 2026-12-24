// Abgleich nach Offline-Änderungen (fueMetaMischen in frontend-src/daten/abgleich.js): nur selbst Geändertes überschreibt
// den aktuellen Serverstand, Änderungen anderer bleiben erhalten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../frontend-src/daten/abgleich.js', import.meta.url), 'utf8');
const teil = src.slice(src.indexOf('// <fueMetaMischen>'), src.indexOf('// </fueMetaMischen>'));
const fueMetaMischen = new Function(`${teil}; return fueMetaMischen;`)();
const m = (o) => '⚙ ' + JSON.stringify(o);
const lies = (s) => JSON.parse(s.slice(1));

test('eigene Änderung und fremde Änderung an anderen Feldern bleiben beide', () => {
  const basis = m({ l: 'Arbeit', no: '', sub: [['A', 0], ['B', 0]] });
  const mein = m({ l: 'Arbeit', no: '', sub: [['A', 1], ['B', 0]] });
  const jetzt = m({ l: 'Arbeit', no: 'Notiz von Ben', sub: [['A', 0], ['B', 0]] });
  assert.deepEqual(lies(fueMetaMischen(basis, mein, jetzt)), { l: 'Arbeit', no: 'Notiz von Ben', sub: [['A', 1], ['B', 0]] });
});

test('gleiches Feld: die eigene Änderung gewinnt', () => {
  const r = fueMetaMischen(m({ q: '1' }), m({ q: '3' }), m({ q: '2' }));
  assert.deepEqual(lies(r), { q: '3' });
});

test('Mein Tag je Person in geteilten Listen wird eine Ebene tiefer zusammengeführt', () => {
  const basis = m({ dy: { anna: '' } });
  const mein = m({ dy: { anna: '2026-12-18' } });
  const jetzt = m({ dy: { ben: '2026-12-18' } });
  assert.deepEqual(lies(fueMetaMischen(basis, mein, jetzt)), { dy: { ben: '2026-12-18', anna: '2026-12-18' } });
});

test('offline entferntes Feld wird entfernt, unverändertes bleibt wie auf dem Server', () => {
  const r = fueMetaMischen(m({ mo: 'x', l: 'A' }), m({ l: 'A' }), m({ mo: 'x', l: 'B' }));
  assert.deepEqual(lies(r), { l: 'B' });
});

test('Merker der Listen: eigene Reihenfolge und Änderungen, dazu alles, was andere angelegt, geändert oder gelöscht haben', () => {
  assert.equal(fueMetaMischen('["A"]', '["A","B"]', '["A","C"]'), '["A","B","C"]');
  assert.equal(fueMetaMischen('["A","B","C"]', '["C","A"]', '["A","B"]'), '["A"]');
  const l = (...x) => JSON.stringify(x); const A = { n: 'A', p: ['anna'] }; const B = { n: 'B', p: ['anna'] };
  assert.equal(fueMetaMischen(l(A, B), l(B, A), l({ ...A, h: '1' }, B, { n: 'Neu', p: ['ben'] })), l(B, { ...A, h: '1' }, { n: 'Neu', p: ['ben'] }));
});

test('ohne ⚙-Block gilt die eigene Fassung', () => {
  assert.equal(fueMetaMischen('Text', 'neu', 'anders'), 'neu');
  assert.equal(fueMetaMischen(m({ a: 1 }), m({ a: 2 }), ''), m({ a: 2 }));
});
