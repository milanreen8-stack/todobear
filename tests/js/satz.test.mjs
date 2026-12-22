// Fälligkeit und Erinnerung aus dem getippten Satz (frontend-src/kern/satz.js), im Eingabefeld und beim Schnell-Hinzufügen
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fueSatz = new Function(`${readFileSync(new URL('../../frontend-src/kern/satz.js', import.meta.url), 'utf8')}; return fueSatz;`)();
const tag = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

test('Deutsch und Englisch: Datum und Uhrzeit kommen aus dem Titel heraus', () => {
  assert.deepEqual(fueSatz('Paket abholen morgen', true), { d: tag(1), r: '', n: 'Paket abholen' });
  assert.deepEqual(fueSatz('Steuer übermorgen um 9 Uhr', true), { d: tag(2), r: `${tag(2)}T09:00:00`, n: 'Steuer' });
  assert.deepEqual(fueSatz('pick up parcel tomorrow at 2pm', false), { d: tag(1), r: `${tag(1)}T14:00:00`, n: 'pick up parcel' });
  assert.deepEqual(fueSatz('Morgenmantel waschen', true), { d: '', r: '', n: 'Morgenmantel waschen' });
});
