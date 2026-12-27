// Tests of the shared-learning worker against a small stand-in for Cloudflare D1 (node:sqlite, in memory).
// Run: node --test cloud/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker, { DEPARTMENTS, LIMITS, normalize, validWord } from '../worker.js';

// D1 API surface the worker uses: prepare().bind().first()/all()/run(), batch()
class Stmt {
  constructor(db, sql, args = []) { this.db = db; this.sql = sql; this.args = args; }
  bind(...args) { return new Stmt(this.db, this.sql, args); }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async run() { this.db.prepare(this.sql).run(...this.args); return { success: true }; }
  _exec() { return /^\s*select/i.test(this.sql) ? { results: this.db.prepare(this.sql).all(...this.args) } : (this.db.prepare(this.sql).run(...this.args), { results: [] }); }
}
const d1 = () => {
  const db = new DatabaseSync(':memory:');
  return {
    raw: db,
    prepare: (sql) => new Stmt(db, sql),
    batch: async (stmts) => {
      db.exec('BEGIN');
      try { const out = stmts.map((s) => s._exec()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
};

const day = (d) => new Date(`${d}T12:00:00Z`);
const send = (env, body, { ip = '203.0.113.1', now = day('2026-12-18') } = {}) => worker.fetch(
  new Request('https://x/v1/contribute', { method: 'POST', body: JSON.stringify(body), headers: { 'cf-connecting-ip': ip } }),
  env, {}, now,
);
const lexicon = async (env, q, now = day('2026-12-18')) => (await worker.fetch(new Request(`https://x/v1/lexicon?${q}`), env, {}, now)).json();
const ID = (n) => `install-${String(n).padStart(12, '0')}`;

test('words are normalised and only short letter words with a known department pass', () => {
  assert.equal(normalize('  Hafer   MILCH '), 'hafer milch');
  for (const w of ['hafermilch', 'crème fraîche', "baby's öl", 'h-milch', 'ab']) assert.ok(validWord(w), w);
  for (const w of ['a', 'milch 2l', 'anna@example.com', 'https://x.de', 'eins zwei drei vier', 'x'.repeat(31), '<script>', '']) {
    assert.ok(!validWord(w), w);
  }
});

test('one installation is enough, the majority wins, a tie goes to the newer vote', async () => {
  const env = { DB: d1() };
  let r = await (await send(env, { id: ID(1), lang: 'de', country: 'DE', items: [{ w: 'Hafermilch', a: 'chilled' }, { w: 'Milch 2l', a: 'chilled' }, { w: 'Zange', a: 'nope' }] })).json();
  assert.deepEqual(r, { ok: true, accepted: 1, rejected: 2 });
  assert.deepEqual((await lexicon(env, 'lang=de&country=DE')).words, { hafermilch: 'chilled' });
  await send(env, { id: ID(2), lang: 'de', country: 'DE', items: [{ w: 'hafermilch', a: 'drinks' }] }, { now: day('2026-12-19') });
  assert.equal((await lexicon(env, 'lang=de&country=DE')).words.hafermilch, 'drinks');
  await send(env, { id: ID(3), lang: 'de', country: 'DE', items: [{ w: 'hafermilch', a: 'chilled' }] });
  assert.equal((await lexicon(env, 'lang=de&country=DE')).words.hafermilch, 'chilled');
  // an installation changing its mind replaces its vote instead of adding one
  await send(env, { id: ID(3), lang: 'de', country: 'DE', items: [{ w: 'hafermilch', a: 'drinks' }] }, { now: day('2026-12-20') });
  assert.equal((await lexicon(env, 'lang=de&country=DE')).words.hafermilch, 'drinks');
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM votes').get().n, 3);
});

test('the country decides first, other words come from the whole language; other languages stay apart', async () => {
  const env = { DB: d1() };
  await send(env, { id: ID(1), lang: 'de', country: 'AT', items: [{ w: 'topfen', a: 'chilled' }, { w: 'semmel', a: 'bakery' }] });
  await send(env, { id: ID(2), lang: 'de', country: 'DE', items: [{ w: 'semmel', a: 'frozen' }] });
  await send(env, { id: ID(3), lang: 'en', country: 'GB', items: [{ w: 'crisps', a: 'snacks' }] });
  assert.deepEqual((await lexicon(env, 'lang=de&country=DE')).words, { semmel: 'frozen', topfen: 'chilled' });
  assert.deepEqual((await lexicon(env, 'lang=de&country=AT')).words, { semmel: 'bakery', topfen: 'chilled' });
  assert.deepEqual((await lexicon(env, 'lang=en')).words, { crisps: 'snacks' });
});

test('nothing personal is stored: installation and address only as salted hashes', async () => {
  const env = { DB: d1() };
  await send(env, { id: ID(7), lang: 'de', country: 'DE', items: [{ w: 'brot', a: 'bakery' }] }, { ip: '198.51.100.77' });
  const dump = JSON.stringify([
    env.DB.raw.prepare('SELECT * FROM votes').all(), env.DB.raw.prepare('SELECT * FROM limits').all(),
  ]);
  assert.ok(!dump.includes(ID(7)) && !dump.includes('198.51.100.77'));
  assert.match(env.DB.raw.prepare('SELECT inst FROM votes').get().inst, /^[0-9a-f]{64}$/);
});

test('daily limits per installation and per address, reset the next day', async () => {
  const env = { DB: d1() };
  const items = (from, n) => Array.from({ length: n }, (_, i) => ({ w: `wort${String.fromCharCode(97 + ((from + i) % 26))}${String.fromCharCode(97 + Math.floor((from + i) / 26) % 26)}x`, a: 'other' }));
  let total = 0;
  for (let k = 0; k < 4; k++) total += (await (await send(env, { id: ID(1), lang: 'de', country: 'DE', items: items(k * 100, 100) })).json()).accepted ?? 0;
  assert.equal(total, LIMITS.perInstall);
  const over = await send(env, { id: ID(1), lang: 'de', country: 'DE', items: items(500, 1) });
  assert.equal(over.status, 429);
  const next = await (await send(env, { id: ID(1), lang: 'de', country: 'DE', items: items(500, 1) }, { now: day('2026-12-19') })).json();
  assert.equal(next.accepted, 1);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM limits WHERE day < ?').get('2026-12-19').n, 0);
});

test('bad requests are refused without touching the database', async () => {
  const env = { DB: d1() };
  for (const body of [{ id: 'kurz', lang: 'de', items: [] }, { id: ID(1), lang: 'DEU', items: [] }, { id: ID(1), lang: 'de', country: 'de', items: [] }, { id: ID(1), lang: 'de' }]) {
    assert.equal((await send(env, body)).status, 400, JSON.stringify(body));
  }
  const big = await worker.fetch(new Request('https://x/v1/contribute', { method: 'POST', body: 'x'.repeat(LIMITS.body + 1) }), env, {}, day('2026-12-18'));
  assert.equal(big.status, 413);
  assert.equal((await worker.fetch(new Request('https://x/v1/lexicon?lang=de&country=Deutschland'), env, {})).status, 400);
  assert.equal((await worker.fetch(new Request('https://x/v1/contribute'), env, {})).status, 405);
  assert.equal((await worker.fetch(new Request('https://x/admin'), env, {})).status, 404);
  assert.equal(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'votes'").get().n, 0);
});

test('department list matches the integration', async () => {
  const { readFile } = await import('node:fs/promises');
  const py = await readFile(new URL('../../custom_components/todo_app/lexicon.py', import.meta.url), 'utf8');
  const block = py.slice(py.indexOf('DEPARTMENTS'), py.indexOf('}\n\n', py.indexOf('DEPARTMENTS')));
  const ids = [...block.matchAll(/^\s{4}"([a-z_]+)":/gm)].map((m) => m[1]);
  assert.deepEqual(ids, DEPARTMENTS);
});

/** A body that comes in pieces, without content-length; counts what was taken. */
const pieces = (size, count) => {
  const taken = { n: 0 };
  const body = new ReadableStream({ pull(c) { if (taken.n++ < count) c.enqueue(new Uint8Array(size).fill(32)); else c.close(); } }, { highWaterMark: 0 });
  return { taken, init: { method: 'POST', body, duplex: 'half' } };
};

test('a body that is too long is refused without reading all of it', async () => {
  const { taken, init } = pieces(8 * 1024, 1000);
  const r = await worker.fetch(new Request('https://x/v1/contribute', init), { DB: d1() });
  assert.deepEqual([r.status, await r.json()], [413, { error: 'too_large' }]);
  assert.ok(taken.n <= 6, `${taken.n} pieces`);
  const announced = pieces(1, 1);
  const q = await worker.fetch(new Request('https://x/v1/contribute', { ...announced.init, headers: { 'content-length': '99999' } }), { DB: d1() });
  assert.deepEqual([q.status, announced.taken.n], [413, 0]);
  // Letters cut in two between pieces, and bytes count, not letters
  const bytes = new TextEncoder().encode(JSON.stringify({ id: ID(1), lang: 'de', country: 'DE', items: [{ w: 'käse', a: 'chilled' }] }));
  const env = { DB: d1() };
  const cut = new ReadableStream({ start(c) { for (const b of bytes) c.enqueue(new Uint8Array([b])); c.close(); } });
  assert.equal((await worker.fetch(new Request('https://x/v1/contribute', { method: 'POST', body: cut, duplex: 'half' }), env)).status, 200);
  assert.deepEqual((await lexicon(env, 'lang=de&country=DE')).words, { käse: 'chilled' });
});
