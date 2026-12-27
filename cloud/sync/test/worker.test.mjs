import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { LIMITS, service } from './runtime.mjs';

const DAY = 86_400_000;
const hash = (t) => createHash('sha256').update(t).digest('hex');
const A = 'token-of-household-a'; const B = 'token-of-household-b'; const C = 'token-of-somebody-else';

const LINK = 'token-from-the-link';
const invited = async () => { const s = service(); return { s, i: await s.post('/v1/invite', { a: hash(A), b: hash(LINK) }) }; };
const paired = async () => {
  const { s, i } = await invited();
  const a = await s.connect(i.box, A);
  const link = await s.connect(i.box, LINK);
  await a.say({ t: 'pair', h: hash(B) });
  link.leave();
  const b = await s.connect(i.box, B);
  a.take(); b.take();
  return { s, i, a, b };
};

test('invite, open the link, talk', async () => {
  const { s, i } = await invited();
  const a = await s.connect(i.box, A);
  assert.deepEqual(a.take(), [{ t: 'peer', on: 0 }]);
  assert.equal(await s.connect(i.box, B), 403);
  const b = await s.connect(i.box, LINK);
  assert.deepEqual([a.take(), b.take()], [[{ t: 'peer', on: 1 }], [{ t: 'peer', on: 1 }]]);
  await b.say({ t: 'put', n: 7, d: 'aGk=' });
  assert.deepEqual([a.take(), b.take()], [[{ t: 'msg', s: 1, d: 'aGk=' }], [{ t: 'ok', n: 7 }]]);
});

test('once the two are paired, the link does not open the mailbox any more', async () => {
  const { s, i, b } = await paired();
  assert.equal(await s.connect(i.box, LINK), 403);
  await b.say({ t: 'pair', h: hash(C) });
  assert.equal(await s.connect(i.box, C), 403);
});

test('only the inviting household pairs; a new attempt with the link starts afresh', async () => {
  const { s, i } = await invited();
  const a = await s.connect(i.box, A);
  const b = await s.connect(i.box, LINK);
  await b.say({ t: 'pair', h: hash(B) });
  await a.say({ t: 'pair' });
  assert.equal(await s.connect(i.box, B), 403);
  await a.say({ t: 'put', n: 1, d: 'eA==' });
  const again = await s.connect(i.box, LINK);
  assert.equal(b.ws.code, 4409);
  assert.deepEqual(again.take(), [{ t: 'peer', on: 1 }]);
});

test('messages wait in order until they are acknowledged', async () => {
  const { s, i, a, b } = await paired();
  b.leave();
  assert.deepEqual(a.take(), [{ t: 'peer', on: 0 }]);
  for (const [n, d] of [[1, 'eA=='], [2, 'eQ==']]) await a.say({ t: 'put', n, d });
  let again = await s.connect(i.box, B);
  assert.deepEqual(again.take().slice(1), [{ t: 'msg', s: 1, d: 'eA==' }, { t: 'msg', s: 2, d: 'eQ==' }]);
  await again.say({ t: 'ack', s: 1 });
  await a.say({ t: 'ack', s: 2 }); // not a's message
  again = await s.connect(i.box, B);
  assert.deepEqual(again.take().slice(1), [{ t: 'msg', s: 2, d: 'eQ==' }]);
});

test('an invitation runs out after a day and leaves nothing', async () => {
  const { s, i } = await invited();
  const a = await s.connect(i.box, A);
  await s.pass(DAY + 60_000);
  assert.equal(a.ws.code, 4404);
  assert.equal(await s.connect(i.box, LINK), 404);
  assert.equal(await s.connect(i.box, A), 404);
});

test('messages are dropped after 30 days and the household hears that it missed some', async () => {
  const { s, i, a, b } = await paired();
  b.leave();
  await a.say({ t: 'put', n: 1, d: 'eA==' });
  await s.pass(20 * DAY);
  await a.say({ t: 'put', n: 2, d: 'eQ==' });
  await s.pass(11 * DAY);
  const again = await s.connect(i.box, B);
  assert.deepEqual(again.take(), [{ t: 'peer', on: 1 }, { t: 'gap' }]);
  assert.deepEqual((await s.connect(i.box, B)).take(), [{ t: 'peer', on: 1 }]);
});

test('too many messages: the full comparison replaces them', async () => {
  const { s, i, a, b } = await paired();
  b.leave();
  const big = 'x'.repeat(LIMITS.message);
  const fit = LIMITS.waitingSize / LIMITS.message;
  for (let n = 0; n <= fit; n++) await a.say({ t: 'put', n, d: big });
  const got = (await s.connect(i.box, B)).take();
  assert.deepEqual(got.map((m) => m.t), ['peer', 'gap', 'msg']);
});

test('limits before pairing and for a single message', async () => {
  const { s, i } = await invited();
  const a = await s.connect(i.box, A); a.take();
  for (let n = 0; n <= LIMITS.before; n++) await a.say({ t: 'put', n, d: 'eA==' });
  assert.deepEqual(a.take().at(-1), { t: 'err', n: LIMITS.before, e: 'full' });
  for (const m of [{ t: 'put', n: 1 }, { t: 'put', n: 'x', d: 'eA==' }]) { await a.say(m); assert.equal(a.take()[0].e, 'bad'); }
  for (const m of ['nonsense', 'null', '{}', '{"t":"ack"}']) await a.say(m);
  assert.deepEqual(a.take(), []);
  await a.say('x'.repeat(LIMITS.message + 201));
  assert.equal(a.ws.code, 1009);
});

test('ending: what waits still arrives, then the mailbox is gone', async () => {
  const { s, i, a, b } = await paired();
  b.leave();
  await a.say({ t: 'put', n: 1, d: 'eA==' });
  await a.say({ t: 'end' });
  a.leave();
  assert.equal(await s.connect(i.box, A), 410);
  const again = await s.connect(i.box, B);
  await again.say({ t: 'ack', s: 1 });
  assert.deepEqual(again.take(), [{ t: 'peer', on: 0 }, { t: 'msg', s: 1, d: 'eA==' }, { t: 'ended' }]);
  assert.equal(await s.connect(i.box, B), 404);
});

test('a withdrawn invitation is gone at once, but only the inviting household can do that', async () => {
  const { s, i } = await invited();
  await (await s.connect(i.box, LINK)).say({ t: 'end' });
  await (await s.connect(i.box, A)).say({ t: 'end' });
  assert.equal(await s.connect(i.box, LINK), 404);
  assert.equal(await s.connect(i.box, A), 404);
});

test('a mailbox in use stays, one nobody connects to goes after half a year', async () => {
  const { s, i, a, b } = await paired();
  await s.pass(400 * DAY);
  assert.notEqual(await s.connect(i.box, B), 404);
  a.leave(); b.leave();
  for (const ws of s.env.BOX.objects.get(i.box).sockets) ws.readyState = 3;
  await s.pass(365 * DAY);
  assert.equal(await s.connect(i.box, A), 404);
});

test('bad requests', async () => {
  const s = service();
  for (const [path, data] of [['/v1/invite', {}], ['/v1/invite', { a: 'x', b: hash(B) }], ['/v1/invite', { a: hash(A), b: hash(A) }], ['/v1/invite', null]]) {
    assert.equal((await s.post(path, data)).status, 400, path);
  }
  assert.equal((await s.call('/v1/invite')).status, 405);
  assert.equal((await s.call('/v1/box/123', {})).status, 404);
  assert.equal((await s.call(`/v1/box/${'0'.repeat(32)}`)).status, 426);
  assert.equal(await s.connect('0'.repeat(32), A), 404);
  assert.equal(s.env.BOX.objects.get('0'.repeat(32)).storage.db.prepare('SELECT COUNT(*) AS n FROM sqlite_master').get().n, 0);
});

test('page of the link: in the language of the browser, without any connection', async () => {
  const s = service();
  const de = await s.call('/e', { headers: { 'accept-language': 'de-DE,de;q=0.9' } });
  const html = await de.text(); assert.match(html, /Eine Liste wird mit dir geteilt/);
  assert.match(de.headers.get('content-security-policy'), /^default-src 'none'; script-src 'sha256-/);
  assert.match(await (await s.call('/e')).text(), /Someone is sharing a list with you/);
  // Who shares which list stands behind the code. Only the code goes to Home Assistant, names never become HTML
  const open = (hash) => {
    const el = {}; const doc = { getElementById: (i) => (el[i] ||= { dataset: { list: '{v} teilt „{n}“ mit dir', shop: '{v} teilt etwas mit dir' } }) };
    new Function('location', 'document', html.match(/<script>([^]*)<\/script>/)[1])({ hash }, doc); return el;
  };
  const code = 'A'.repeat(43); const target = `homeassistant://navigate/todo-app?einladung=${code}`;
  assert.deepEqual([open(`#${code}`).ha.href, open(`#${code}`).h.textContent], [target, undefined]);
  const named = open(`#${code}&v=Anna%20%26%20Ben&n=%3Cb%3E%7Bv%7D`);
  assert.deepEqual([named.ha.href, named.h.textContent], [target, 'Anna & Ben teilt „<b>{v}“ mit dir']);
  assert.equal(open(`#${code}&v=Anna&n=`).h.textContent, 'Anna teilt etwas mit dir');
  assert.equal(open(`#${code}x`).no.hidden, false);
});

/** A body that comes in pieces, without content-length; counts what was taken. */
const pieces = (size, count) => {
  const taken = { n: 0 };
  const body = new ReadableStream({ pull(c) { if (taken.n++ < count) c.enqueue(new Uint8Array(size).fill(32)); else c.close(); } }, { highWaterMark: 0 });
  return { taken, init: { method: 'POST', body, duplex: 'half' } };
};

test('an invitation that is too long is refused without reading all of it', async () => {
  const s = service();
  const { taken, init } = pieces(300, 1000);
  assert.equal((await s.call('/v1/invite', init)).status, 413);
  assert.ok(taken.n <= 5, `${taken.n} pieces`);
  assert.equal((await s.call('/v1/invite', { method: 'POST' })).status, 400);
  assert.equal(s.all.length, 0);
});
