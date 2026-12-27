// TodoBear: mailbox between two households that share task lists.
//
// Both Home Assistants connect to it from inside their network, so neither has to be reachable from outside. It passes
// messages on and keeps them while the other household is off. The messages are encrypted by the integration; this
// service has no key and cannot read lists, tasks or names.
//
// GET  /e                     page behind an invitation link; what follows the # stays in the browser (page.js)
// POST /v1/invite  {a, b}     → {box, until}   new mailbox: SHA-256 of the access tokens of the inviting household and
//                             of the one that has the link
// GET  /v1/box/<box>          WebSocket, "Authorization: Bearer <token>"
//
// Messages on the WebSocket (JSON), from a household:
//   {t:'put', n, d}   keep d (base64) for the other one; answered with {t:'ok', n} or {t:'err', n, e}
//   {t:'ack', s}      message s arrived and is stored, it can go
//   {t:'pair', h}     (from the inviting one) the other household accepted: keep this mailbox. h is the hash of the
//                     token it uses from now on, so the link in the chat does not open the mailbox any more
//   {t:'end'}         stop sharing; what is waiting for the other household is still delivered
// and to it:
//   {t:'msg', s, d}   a message of the other household
//   {t:'peer', on}    whether the other household is connected, 1 or 0
//   {t:'gap'}         messages were dropped (too old or too many): compare the lists in full
//   {t:'ended'}       the other household stopped sharing; everything it sent has been delivered
import { DurableObject } from 'cloudflare:workers';
import { page } from './page.js';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const LIMITS = {
  body: 1000, // bytes of an invitation
  message: 256 * 1024, // characters of d
  waiting: 5000, // messages waiting for one household
  waitingSize: 8 * 1024 * 1024,
  before: 20, // the same before the two are paired
  beforeSize: 64 * 1024,
  keep: 30 * DAY,
  invite: DAY,
  idle: 180 * DAY, // mailbox nobody connected to
};

const HASH = /^[0-9a-f]{64}$/;
const BOX = /^[0-9a-f]{32}$/;

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
});
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (text) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
const other = (role) => (role === 'a' ? 'b' : 'a');

/** Object that runs and stores its data only where JURISDICTION says (EU). Empty for local tests: workerd has none. */
const object = (env, ns, name) => { const sub = env.JURISDICTION ? ns.jurisdiction(env.JURISDICTION) : ns; return sub.get(sub.idFromName(name)); };

/** Mailbox of two households: a invited, b joined. */
export class Box extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.meta = {};
    // Only an invitation makes a mailbox: looking for one that does not exist leaves nothing behind
    if (this.sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'meta'").toArray().length) this.read();
    // Idle connections do not keep the object in memory; it answers these without waking up
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  read() {
    this.meta = Object.fromEntries(this.sql.exec('SELECT k, v FROM meta').toArray().map((r) => [r.k, JSON.parse(r.v)]));
    this.load = null;
  }

  set(k, v) {
    if (this.meta[k] === v) return;
    this.meta[k] = v;
    this.sql.exec('INSERT INTO meta (k, v) VALUES (?1, ?2) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v));
  }

  /** What waits per household: [messages, characters]. Counted once after waking up, then kept in step. */
  waiting(role) {
    if (!this.load) {
      this.load = { a: [0, 0], b: [0, 0] };
      for (const r of this.sql.exec('SELECT role, COUNT(*) AS n, SUM(LENGTH(d)) AS size FROM msg GROUP BY role')) this.load[r.role] = [r.n, r.size];
    }
    return this.load[role];
  }

  async wipe() {
    for (const ws of this.ctx.getWebSockets()) ws.close(4404, 'gone');
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.meta = {};
    this.load = null;
  }

  async open(box, until, a, b) {
    this.sql.exec('CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE msg (s INTEGER PRIMARY KEY, role TEXT NOT NULL, at INTEGER NOT NULL, d TEXT NOT NULL)');
    this.set('box', box);
    this.set('a', a);
    this.set('b', b);
    await this.ctx.storage.setAlarm(until);
  }

  async fetch(request) {
    const token = /^Bearer ([\x21-\x7e]{16,200})$/.exec(request.headers.get('authorization') || '')?.[1];
    if (!this.meta.a) return json({ error: 'not_found' }, 404);
    const h = token ? await sha256(token) : '';
    const role = h && h === this.meta.a ? 'a' : h && h === this.meta.b ? 'b' : null;
    if (!role) return json({ error: 'forbidden' }, 403);
    if (this.meta.ended === role) return json({ error: 'ended' }, 410);

    for (const ws of this.ctx.getWebSockets(role)) ws.close(4409, 'replaced');
    // A new attempt with the link: answers to the last one are of no use
    if (role === 'b' && !this.meta.paired) { this.sql.exec("DELETE FROM msg WHERE role = 'b'"); this.load = null; }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [role]);
    // Once a day is enough to know that a mailbox is in use
    if (Date.now() - (this.meta.seen || 0) > DAY) this.set('seen', Date.now());

    const say = (m) => server.send(JSON.stringify(m));
    say({ t: 'peer', on: this.sockets(other(role)).length ? 1 : 0 });
    if (this.meta[`gap_${role}`]) { say({ t: 'gap' }); this.set(`gap_${role}`, 0); }
    for (const r of this.sql.exec('SELECT s, d FROM msg WHERE role = ?1 ORDER BY s', role)) say({ t: 'msg', s: r.s, d: r.d });
    if (this.meta.ended && !this.waiting(role)[0]) await this.over(role);
    else this.tell(other(role), { t: 'peer', on: 1 });
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Open connections of a household. One that is closing still shows up in getWebSockets. */
  sockets(role) { return this.ctx.getWebSockets(role).filter((ws) => ws.readyState === WebSocket.OPEN); }

  tell(role, m) { for (const ws of this.sockets(role)) ws.send(JSON.stringify(m)); }

  /** The other household ended it and everything arrived: say so and delete the mailbox. */
  async over(role) { this.tell(role, { t: 'ended' }); await this.wipe(); }

  async webSocketMessage(ws, raw) {
    const role = this.ctx.getTags(ws)[0];
    if (typeof raw !== 'string' || raw.length > LIMITS.message + 200) { ws.close(1009, 'too big'); return; }
    if (!this.meta.a) return; // deleted meanwhile
    let m;
    try { m = JSON.parse(raw); } catch { m = null; }
    if (m?.t === 'put') await this.put(ws, role, m);
    else if (m?.t === 'ack' && Number.isInteger(m.s)) await this.ack(role, m.s);
    else if (m?.t === 'pair' && role === 'a' && HASH.test(m.h ?? '') && !this.meta.paired) await this.pair(m.h);
    else if (m?.t === 'end') await this.end(role);
  }

  async put(ws, role, m) {
    const no = (e) => ws.send(JSON.stringify({ t: 'err', n: m.n, e }));
    if (!Number.isInteger(m.n) || typeof m.d !== 'string' || !m.d || m.d.length > LIMITS.message) { no('bad'); return; }
    if (this.meta.ended) { no('ended'); return; }
    if (this.env.PUTS && !(await this.env.PUTS.limit({ key: this.meta.box })).success) { no('slow'); return; }
    const to = other(role);
    const w = this.waiting(to);
    const [most, size] = this.meta.paired ? [LIMITS.waiting, LIMITS.waitingSize] : [LIMITS.before, LIMITS.beforeSize];
    if (w[0] >= most || w[1] + m.d.length > size) {
      if (!this.meta.paired) { no('full'); return; }
      // The other household is away for long: it compares the lists in full when it is back
      this.sql.exec('DELETE FROM msg WHERE role = ?1', to);
      w[0] = w[1] = 0;
      this.set(`gap_${to}`, 1);
      this.tell(to, { t: 'gap' });
    }
    const now = Date.now();
    const { s } = this.sql.exec('INSERT INTO msg (role, at, d) VALUES (?1, ?2, ?3) RETURNING s', to, now, m.d).one();
    w[0] += 1;
    w[1] += m.d.length;
    if (this.meta.paired) {
      const alarm = await this.ctx.storage.getAlarm();
      if (alarm === null || alarm > now + LIMITS.keep) await this.ctx.storage.setAlarm(now + LIMITS.keep);
    }
    this.tell(to, { t: 'msg', s, d: m.d });
    ws.send(JSON.stringify({ t: 'ok', n: m.n }));
  }

  async ack(role, s) {
    const gone = this.sql.exec('DELETE FROM msg WHERE s = ?1 AND role = ?2 RETURNING LENGTH(d) AS size', s, role).toArray();
    if (gone.length && this.load) { this.load[role][0] -= 1; this.load[role][1] -= gone[0].size; }
    if (this.meta.ended === other(role) && !this.waiting(role)[0]) await this.over(role);
  }

  async pair(h) {
    this.set('b', h);
    this.set('paired', 1);
    this.set('seen', Date.now());
    await this.ctx.storage.setAlarm(Date.now() + LIMITS.idle);
  }

  async end(role) {
    if (!this.meta.paired && role === 'b') return;
    // An invitation withdrawn, or ended by both: nothing left to deliver
    if (!this.meta.paired || this.meta.ended === other(role)) { await this.wipe(); return; }
    if (this.meta.ended) return;
    this.set('ended', role);
    const to = other(role);
    if (this.sockets(to).length && !this.waiting(to)[0]) await this.over(to);
  }

  webSocketClose(ws, code) { this.left(ws, code); }

  webSocketError(ws) { this.left(ws); }

  left(ws, code) {
    const role = this.ctx.getTags(ws)[0];
    try { ws.close(code === 1005 || code === 1006 || !code ? 1000 : code, 'bye'); } catch { /* already closed */ }
    if (!this.sockets(role).some((x) => x !== ws)) this.tell(other(role), { t: 'peer', on: 0 });
  }

  /** Clean up: invitation run out, messages too old, mailbox not used any more. */
  async alarm() {
    const now = Date.now();
    if (!this.meta.a) return;
    if (!this.meta.paired) { await this.wipe(); return; }
    if (this.ctx.getWebSockets().length) this.set('seen', now);
    if (now - (this.meta.seen || 0) >= LIMITS.idle) { await this.wipe(); return; }
    for (const r of this.sql.exec('SELECT DISTINCT role FROM msg WHERE at <= ?1', now - LIMITS.keep).toArray()) {
      // Without the first ones, the rest is of no use either
      this.sql.exec('DELETE FROM msg WHERE role = ?1', r.role);
      this.set(`gap_${r.role}`, 1);
      this.tell(r.role, { t: 'gap' });
    }
    this.load = null;
    if (this.meta.ended && !this.waiting(other(this.meta.ended))[0]) { await this.wipe(); return; }
    const { first } = this.sql.exec('SELECT MIN(at) AS first FROM msg').one();
    await this.ctx.storage.setAlarm(Math.min(first === null ? Infinity : first + LIMITS.keep, this.meta.seen + LIMITS.idle));
  }
}

/** Text of the body, null once it is longer than max bytes: the rest is not read, whatever content-length says. */
const readCapped = async (request, max) => {
  if (Number(request.headers.get('content-length') || 0) > max) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = ''; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) { await reader.cancel().catch(() => {}); return null; }
    text += decoder.decode(value, { stream: true });
  }
};

async function invite(request, env) {
  const text = await readCapped(request, LIMITS.body);
  if (text === null) return json({ error: 'too_large' }, 413);
  let b;
  try { b = JSON.parse(text); } catch { return json({ error: 'bad_request' }, 400); }
  if (!HASH.test(b?.a ?? '') || !HASH.test(b?.b ?? '') || b.a === b.b) return json({ error: 'bad_request' }, 400);
  const box = hex(crypto.getRandomValues(new Uint8Array(16)));
  const until = Date.now() + LIMITS.invite;
  await object(env, env.BOX, box).open(box, until, b.a, b.b);
  return json({ box, until });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const post = pathname === '/v1/invite' ? invite : null;
    const box = /^\/v1\/box\/([0-9a-f]+)$/.exec(pathname)?.[1];
    if (pathname === '/') return new Response('TodoBear household sharing. https://github.com/milanreen8-stack/todobear\n');
    if (pathname === '/e') return page(request);
    if (!post && !box) return json({ error: 'not_found' }, 404);
    if (post && request.method !== 'POST') return json({ error: 'method' }, 405, { allow: 'POST' });
    // Per address and minute, counted by Cloudflare, nothing is stored here
    const from = request.headers.get('cf-connecting-ip') || '';
    const limit = post ? env.INVITES : env.CONNECTS;
    if (limit && !(await limit.limit({ key: from })).success) return json({ error: 'limit' }, 429, { 'retry-after': '60' });
    try {
      if (post) return await post(request, env);
      if (!BOX.test(box)) return json({ error: 'not_found' }, 404);
      if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'upgrade' }, 426, { upgrade: 'websocket' });
      return await object(env, env.BOX, box).fetch(request);
    } catch (e) {
      console.error(e);
      return json({ error: 'server' }, 500);
    }
  },
};
